"""Makes Chatterbox Turbo quicker on a normal PC processor.

1. The voice model runs in 8-bit numbers instead of 32-bit.
2. Each voice sample is read once and remembered, not re-read for every sentence.
3. The sound painter uses a shorter piece of the sample.
"""
import copy

import torch
import torch.nn.functional as F
from transformers.pytorch_utils import Conv1D


def _quantize(root):
    """GPT-2's Conv1D layers are plain linear layers stored sideways; swap each for an 8-bit one."""
    for m in list(root.modules()):
        for name, child in list(m.named_children()):
            if isinstance(child, Conv1D):
                n_in, n_out = child.weight.shape
                lin = torch.nn.Linear(n_in, n_out)
                lin.weight = torch.nn.Parameter(child.weight.detach().t().contiguous(), requires_grad=False)
                lin.bias = torch.nn.Parameter(child.bias.detach(), requires_grad=False)
                setattr(m, name, lin)
    torch.ao.quantization.quantize_dynamic(root, {torch.nn.Linear}, dtype=torch.qint8, inplace=True)


def _pick(logits, seen, temperature, top_k, top_p, penalty):
    """Same choices as Chatterbox's own sampler, in one small step."""
    logits = logits / temperature
    vals, idx = torch.topk(logits, min(top_k, logits.numel()))
    probs = F.softmax(vals, -1)
    keep = probs.cumsum(-1) - probs < top_p
    vals, idx = vals[keep], idx[keep]
    hit = torch.isin(idx, seen)
    vals = torch.where(hit, torch.where(vals < 0, vals * penalty, vals / penalty), vals)
    return idx[torch.multinomial(F.softmax(vals, -1), 1)]


class FastVoice:
    def __init__(self, tts, int8=True, ref_seconds=6):
        self.tts, self.sr, self.voices, self.prefix = tts, tts.sr, {}, {}
        tts.DEC_COND_LEN = int(ref_seconds * tts.sr)
        if int8:
            _quantize(tts.t3.tfmr)

    def learn(self, who, sample):
        """Read a voice sample once. After this, plan() and paint() can speak as that person."""
        self.tts.prepare_conditionals(str(sample))
        self.voices[who] = self.tts.conds

    @torch.inference_mode()
    def _tokens(self, text, temperature, who, top_k=1000, top_p=.95, penalty=1.2, longest=420):
        t3, cond = self.tts.t3, self._voice(who).t3
        ids = self.tts.tokenizer(text, return_tensors="pt").input_ids
        start = torch.full((1, 1), t3.hp.start_speech_token, dtype=torch.long)
        embeds, n_cond = t3.prepare_input_embeds(t3_cond=cond, text_tokens=ids, speech_tokens=start, cfg_weight=0.0)
        if who not in self.prefix:
            self.prefix[who] = t3.tfmr(inputs_embeds=embeds[:, :n_cond], use_cache=True).past_key_values
        past = copy.deepcopy(self.prefix[who])
        out = t3.tfmr(inputs_embeds=embeds[:, n_cond:], past_key_values=past, use_cache=True)
        said = start[0]
        # A short sentence that runs on and on has gone wrong, so the limit follows the text.
        for _ in range(min(longest, 60 + 4 * len(text))):
            tok = _pick(t3.speech_head(out[0][:, -1])[0], said, temperature, top_k, top_p, penalty)
            if tok.item() == t3.hp.stop_speech_token:
                break
            said = torch.cat([said, tok])
            out = t3.tfmr(inputs_embeds=t3.speech_emb(tok[None]), past_key_values=out.past_key_values, use_cache=True)
        return said[1:]

    # Two steps, so the next sentence can be planned while this one is being painted.
    # Planning gains nothing past 3 cores; painting uses all it can get.
    def _voice(self, who):
        return self.voices.get(who) or self.tts.conds

    def plan(self, text, temperature=.8, who="santa"):
        from chatterbox.tts_turbo import S3GEN_SIL, punc_norm
        torch.set_num_threads(3)
        toks = self._tokens(punc_norm(text), temperature, who)
        return torch.cat([toks[toks < 6561], torch.tensor([S3GEN_SIL] * 3)])

    def paint(self, toks, who="santa"):
        torch.set_num_threads(6)
        wav, _ = self.tts.s3gen.inference(speech_tokens=toks, ref_dict=self._voice(who).gen, n_cfm_timesteps=2)
        return self.tts.watermarker.apply_watermark(wav.squeeze(0).detach().cpu().numpy(), sample_rate=self.sr)
