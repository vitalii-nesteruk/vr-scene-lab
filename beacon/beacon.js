const lamp = document.querySelector('#lamp');
const scene = lamp.sceneEl || document.querySelector('a-scene');
const onColor = document.querySelector('#on-color');
const offColor = document.querySelector('#off-color');
const pulse = document.querySelector('#pulse');
const toggle = document.querySelector('#toggle');
const state = document.querySelector('#state');
let isOn = false;

function renderLamp() {
  lamp.setAttribute('color', isOn ? onColor.value : offColor.value);
  state.textContent = isOn ? 'Лампу увімкнено' : 'Лампу вимкнено';
  if (isOn && pulse.checked) {
    lamp.setAttribute('animation__pulse', 'property: scale; from: 1 1 1; to: 1.2 1.2 1.2; dir: alternate; dur: 700; loop: true; easing: easeInOutSine');
  } else {
    lamp.removeAttribute('animation__pulse');
    lamp.setAttribute('scale', '1 1 1');
  }
}

function toggleLamp() {
  isOn = !isOn;
  renderLamp();
}

function start() {
  lamp.addEventListener('click', toggleLamp);
  toggle.addEventListener('click', toggleLamp);
  for (const control of [onColor, offColor, pulse]) {
    control.addEventListener('input', renderLamp);
  }
  renderLamp();
  toggle.disabled = false;
}

if (scene.hasLoaded) start();
else scene.addEventListener('loaded', start, { once: true });
