// Твій код: обери фігуру, підпишися на подію, задай реакцію.
const scene = document.querySelector('a-scene');
if (scene.hasLoaded) setup();
else scene.addEventListener('loaded', setup, {once: true});

function setup() {
  const sphere = document.querySelector('#sphere');
  const originalColor = sphere.getAttribute('color');

  VRTools.on(sphere, VRTools.events.click, () => {
    VRTools.jump(sphere, 1, 350); // висота в метрах, час підйому в мс
  });

  VRTools.on(sphere, VRTools.events.enter, () => {
    VRTools.setColor(sphere, '#ffcc00');
  });

  VRTools.on(sphere, VRTools.events.leave, () => {
    VRTools.setColor(sphere, originalColor);
  });

  // Спробуй додати реакцію кубу або циліндру за тим самим зразком.
}
