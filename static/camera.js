// The camera inside the app: see herself, turn it around, snap. Choosing a saved photo is here too.
const $ = s => document.querySelector(s), box = $('#cam'), video = $('#camView');
export function createCamera({ onPhoto, sound }) {
  let stream = null, front = true, turn = 0;
  const stop = () => { turn++; stream?.getTracks().forEach(t => t.stop()); stream = null; video.srcObject = null; };
  async function start() {
    stop(); const mine = turn; box.dataset.state = 'wait'; $('#camNote').textContent = 'Opening the camera…';
    try {
      const want = { facingMode: front ? 'user' : 'environment', width: { ideal: 1280 }, height: { ideal: 1280 } };
      // Some phones need a moment to let go of one side before opening the other, so a refusal gets one more, simpler try.
      const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: want }).catch(async e => { if (e.name === 'NotAllowedError') throw e; await new Promise(r => setTimeout(r, 400)); return navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: want.facingMode } }); });
      if (mine !== turn || !box.open) return s.getTracks().forEach(t => t.stop());
      stream = s; video.srcObject = s; const facing = s.getVideoTracks()[0]?.getSettings().facingMode; video.classList.toggle('mirror', facing ? facing === 'user' : front); await video.play(); if (mine === turn) { box.dataset.state = 'on'; $('#camNote').textContent = front ? 'Smile! Santa wants to see you.' : 'Point it at what you want to show Santa.'; }
    } catch (e) { if (mine !== turn) return; box.dataset.state = 'off'; $('#camNote').textContent = e.name === 'NotAllowedError' ? 'The camera is turned off for this app. A grown-up can allow it in the phone\'s settings, or use the buttons below.' : 'The camera did not open here. Use one of the buttons below.'; }
  }
  $('#camSnap').onclick = async () => {
    if (box.dataset.state !== 'on' || !video.videoWidth) return; sound(); const side = Math.min(video.videoWidth, video.videoHeight), c = document.createElement('canvas'); c.width = c.height = Math.min(900, side);
    c.getContext('2d').drawImage(video, (video.videoWidth - side) / 2, (video.videoHeight - side) / 2, side, side, 0, 0, c.width, c.height); const pic = await new Promise(r => c.toBlob(r, 'image/jpeg', .9)); box.close(); if (pic) onPhoto(pic);
  };
  $('#camTurn').onclick = () => { front = !front; start(); };
  $('#camPick').onclick = () => $('#file').click(); $('#camPhone').onclick = () => $('#shot').click(); $('#camClose').onclick = () => box.close();
  for (const id of ['#file', '#shot']) $(id).onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) { box.close(); onPhoto(f); } };
  box.addEventListener('close', stop); document.addEventListener('visibilitychange', () => { if (!box.open) return; document.hidden ? stop() : start(); });
  return { open() { front = true; box.showModal(); start(); } };
}
