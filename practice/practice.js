const find = selector => document.querySelector(selector);
const scene = find('a-scene');
const collision = new URLSearchParams(location.search).get('mode') === 'push';
const crystals = [...document.querySelectorAll('a-octahedron')];
const door = find('#door');
const ball = find('#ball');
const cube = find('#cube');
const statusLine = find('output');
const form = find('form');
const title = collision ? 'Зіткнення об’єктів' : 'Кодовий замок';
find('h1').textContent = title;
document.title = title + ' · VR Scene Lab';
find('#lock').setAttribute('visible', !collision);
find('#track').setAttribute('visible', collision);
let applied = false;
let unsubscribe;
let drag;

if (collision) {
  find('#task').textContent = 'Впиши назву дії, яка відсуне куб від кулі, і відстань від 0,5 до 2 м. Застосуй код. Перетягни жовту кулю вправо до куба.';
  find('#snippet').innerHTML = `VRTools.onCollision(ball, cube, () => {
  VRTools.<input name="action" aria-label="Назва дії" placeholder="дія">(cube, ball, <input name="distance" aria-label="Метри" placeholder="метри" inputmode="decimal">);
  VRTools.setColor(cube, '#28d9ae');
});`;
  find('#hint').textContent = 'Введи push і число 1. Перша фігура в push отримує поштовх, друга задає напрямок. Усе між фігурними дужками виконується на початку контакту.';
  find('#check').textContent = 'Куб має змінити колір і посунутися. Скинь сцену й повтори з іншою відстанню. Чи зміниться результат, якщо зупинити кулю до контакту?';
} else {
  find('#task').textContent = 'Три кристали керують дверима. Допиши назви двох методів у жовтих полях. Перший перемикає один кристал, другий перевіряє, чи активні всі три. Застосуй код і клацай по кристалах.';
  find('#snippet').innerHTML = `function onClick(crystal) {
  const active =
    VRTools.<input name="action" aria-label="Перемкнути стан" placeholder="метод">(crystal);
  VRTools.renderLamp(crystal, active,
    { onColor: '#28d9ae',
      offColor: '#ef805e',
      pulsate: true });

  if (VRTools.<input name="condition" aria-label="Перевірити всі стани" placeholder="метод">(crystals)) {
    VRTools.moveTo(door, 0, 4.5, -5.85);
  } else {
    VRTools.moveTo(door, 0, 1.5, -5.85);
  }
}`;
  find('#hint').textContent = 'Введи toggleState у перше поле, allActive у друге. crystal — кристал, по якому клацнули, crystals — усі три. Якщо умова в if виконується, двері піднімаються. Інакше спрацьовує else.';
  find('#check').textContent = 'Активуй два кристали. Двері мають залишитися внизу. Активуй третій, потім вимкни будь-який. Повтори в іншому порядку. Що визначає положення дверей?';
}

function resetScene() {
  drag = null;
  for (const figure of [...crystals, door, ball, cube]) VRTools.reset(figure);
  statusLine.textContent = applied ? (collision ? 'Перетягни кулю до куба.' : 'Активовано 0 із 3') : 'Заповни обидва поля й застосуй код.';
}

function start() {
  const {THREE} = AFRAME;
  const ray = new THREE.Raycaster();
  const canvas = scene.canvas;
  // На вузькому екрані відсуваємо камеру, щоб було видно всю доріжку.
  function frameScene() {
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const halfWidth = collision ? 3.6 : 2.1;
    const distance = halfWidth / (aspect * Math.tan(scene.camera.fov * Math.PI / 360));
    scene.camera.el.object3D.position.z = Math.max(0, distance - (collision ? 4.5 : 3.5));
  }
  new ResizeObserver(frameScene).observe(canvas);
  frameScene();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 5);
  const point = new THREE.Vector3();
  function aim(event) {
    const box = canvas.getBoundingClientRect();
    ray.setFromCamera({
      x: 2 * (event.clientX - box.left) / box.width - 1,
      y: 1 - 2 * (event.clientY - box.top) / box.height
    }, scene.camera);
    ray.ray.intersectPlane(plane, point);
  }
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    aim(event);
    const hit = (collision ? [ball] : crystals).find(el => ray.intersectObject(el.object3D, true).length);
    if (!hit) return;
    if (!applied) {
      statusLine.textContent = 'Спочатку заповни поля й натисни «Застосувати JS».';
      return;
    }
    if (!collision) {
      hit.emit('click', {}, false);
      return;
    }
    drag = {id: event.pointerId, offset: ball.object3D.position.x - point.x};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    aim(event);
    const x = Math.max(-2.7, Math.min(point.x + drag.offset, -1));
    VRTools.moveTo(ball, x, .56, -5, 0);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });

  for (const crystal of crystals) {
    VRTools.on(crystal, VRTools.events.click, () => {
      if (!applied) return;
      const active = VRTools.toggleState(crystal);
      VRTools.renderLamp(crystal, active, {onColor: '#28d9ae', offColor: '#ef805e', pulsate: true});
      const open = VRTools.allActive(crystals);
      VRTools.moveTo(door, 0, open ? 4.5 : 1.5, -5.85);
      statusLine.textContent = 'Активовано ' + crystals.filter(VRTools.getState).length + ' із 3';
    });
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const action = fields.get('action').trim();
    const distance = Number(fields.get('distance')?.replace(',', '.'));
    const correct = collision
      ? action === 'push' && distance >= .5 && distance <= 2
      : action === 'toggleState' && fields.get('condition').trim() === 'allActive';
    if (!correct) {
      statusLine.textContent = 'Перевір обидва поля за підказкою. Зверни увагу на великі літери.';
      return;
    }
    unsubscribe?.();
    applied = true;
    resetScene();
    if (collision) {
      unsubscribe = VRTools.onCollision(ball, cube, () => {
        VRTools.push(cube, ball, distance);
        VRTools.setColor(cube, '#28d9ae');
        statusLine.textContent = 'Контакт! Поштовх на ' + distance + ' м. Скинь сцену для наступної спроби.';
      });
    }
  });
  find('#reset').onclick = resetScene;
  find('#restore').onclick = () => {
    form.reset();
    unsubscribe?.();
    applied = false;
    resetScene();
  };
  form.querySelector('button').disabled = false;
  resetScene();
}

if (scene.hasLoaded) start();
else scene.addEventListener('loaded', start, {once: true});
