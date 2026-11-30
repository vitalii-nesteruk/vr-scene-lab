const lamp = document.querySelector('#lamp');
const scene = lamp.sceneEl || document.querySelector('a-scene');
const onColor = document.querySelector('#on-color');
const offColor = document.querySelector('#off-color');
const pulse = document.querySelector('#pulse');
const toggle = document.querySelector('#toggle');
const state = document.querySelector('#state');
let isOn = false;

function renderLamp() {
  VRTools.renderLamp(lamp, isOn, {
    onColor: onColor.value,
    offColor: offColor.value,
    pulsate: pulse.checked
  });
  state.textContent = isOn ? 'Лампу увімкнено' : 'Лампу вимкнено';
}

function toggleLamp() {
  isOn = !isOn;
  renderLamp();
}

function start() {
  VRTools.on(lamp, VRTools.events.click, toggleLamp);
  toggle.addEventListener('click', toggleLamp);
  for (const control of [onColor, offColor, pulse]) {
    control.addEventListener('input', renderLamp);
  }
  renderLamp();
  toggle.disabled = false;
}

if (scene.hasLoaded) start();
else scene.addEventListener('loaded', start, { once: true });
