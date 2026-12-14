// Готові дії для A-Frame. Учнівський код використовує VRTools.jump().
(() => {
  const active = new WeakMap();
  function jump(figure, height = 1, duration = 350) {
    if (!figure?.object3D) throw new Error('VRTools.jump: фігуру не знайдено. Перевір її id.');
    if (!Number.isFinite(height) || height < 0 || !Number.isFinite(duration) || duration <= 0) {
      throw new Error('VRTools.jump: висота має бути невід’ємним числом, час — додатним числом у мс.');
    }
    remember(figure);
    stopMove(figure);
    active.get(figure)?.();
    const start = {...figure.getAttribute('position')};
    const finish = () => {
      figure.removeEventListener('animationcomplete__studentjump', finish);
      figure.removeAttribute('animation__studentjump');
      figure.setAttribute('position', start);
      active.delete(figure);
    };
    active.set(figure, finish);
    figure.addEventListener('animationcomplete__studentjump', finish, {once: true});
    figure.setAttribute('animation__studentjump', {
      property: 'position', from: `${start.x} ${start.y} ${start.z}`,
      to: `${start.x} ${start.y + height} ${start.z}`,
      dur: duration, loop: 2, dir: 'alternate', easing: 'easeInOutSine'
    });
  }
  const events = Object.freeze({
    click: 'click', enter: 'mouseenter', leave: 'mouseleave',
    dragStart: 'vr-drag-start', dragEnd: 'vr-drag-end'
  });

  function on(figure, event, handler) {
    figure.addEventListener(event, handler);
  }

  function setColor(figure, color) {
    remember(figure);
    figure.setAttribute('color', color);
  }

  const restingScales = new WeakMap();
  function pulse(figure, enabled = true) {
    if (!enabled) {
      const scale = restingScales.get(figure);
      if (scale) {
        figure.removeAttribute('animation__vrtoolspulse');
        figure.setAttribute('scale', scale);
        restingScales.delete(figure);
      }
      return;
    }
    if (restingScales.has(figure)) return;
    const {x, y, z} = figure.getAttribute('scale');
    remember(figure);
    restingScales.set(figure, {x, y, z});
    figure.setAttribute('animation__vrtoolspulse', {
      property: 'scale', from: `${x} ${y} ${z}`,
      to: `${1.2*x} ${1.2*y} ${1.2*z}`, dur: 700,
      loop: true, dir: 'alternate', easing: 'easeInOutSine'
    });
  }

  function renderLamp(figure, isOn, options = {}) {
    states.set(figure, Boolean(isOn));
    const {onColor = '#ffcb42', offColor = '#344450', pulsate = false} = options;
    setColor(figure, isOn ? onColor : offColor);
    pulse(figure, isOn && pulsate);
  }

  function cancelJump(figure) {
    active.get(figure)?.();
  }

  const states = new WeakMap();
  const origins = new WeakMap();
  const moves = new WeakMap();

  function remember(figure) {
    if (origins.has(figure)) return;
    origins.set(figure, {
      position: figure.object3D.position.clone(),
      color: figure.getAttribute('color')
    });
  }

  function getState(figure) {
    return states.get(figure) ?? false;
  }

  function toggleState(figure) {
    const next = !getState(figure);
    states.set(figure, next);
    return next;
  }

  function allActive(figures) {
    const list = Array.from(figures);
    return list.length > 0 && list.every(getState);
  }

  function stopMove(figure) {
    cancelAnimationFrame(moves.get(figure));
    moves.delete(figure);
  }

  function moveTo(figure, x, y, z, duration = 500) {
    if (![x, y, z, duration].every(Number.isFinite) || duration < 0) {
      throw new Error('Укажи три координати й невід’ємний час у мс.');
    }
    remember(figure);
    cancelJump(figure);
    stopMove(figure);
    const start = figure.object3D.position.clone();
    const target = new AFRAME.THREE.Vector3(x, y, z);
    const begin = performance.now();
    function step(now) {
      const t = duration ? Math.min(1, Math.max(0, (now - begin) / duration)) : 1;
      figure.object3D.position.lerpVectors(start, target, t * t * (3 - 2 * t));
      if (t < 1 && figure.isConnected) moves.set(figure, requestAnimationFrame(step));
      else moves.delete(figure);
    }
    step(begin);
  }

  function reset(figure) {
    stopMove(figure);
    cancelJump(figure);
    pulse(figure, false);
    states.delete(figure);
    const origin = origins.get(figure);
    if (!origin) return;
    figure.object3D.position.copy(origin.position);
    if (origin.color != null) figure.setAttribute('color', origin.color);
    origins.delete(figure);
  }

  function push(target, source, distance = 1) {
    if (!Number.isFinite(distance) || distance < 0) throw new Error('Укажи відстань у метрах від нуля.');
    const position = target.object3D.position;
    const delta = position.clone().sub(source.object3D.position);
    delta.y = 0;
    if (!delta.lengthSq()) return;
    delta.setLength(distance);
    moveTo(target, position.x + delta.x, position.y, position.z + delta.z, 320);
  }

  // Перевіряємо лише геометрію фігур, без рамки вибору редактора.
  function onCollision(first, second, handler) {
    if (!first?.object3D || !second?.object3D || typeof handler !== 'function') {
      throw new Error('Для зіткнення потрібні дві фігури й функція реакції.');
    }
    const {Box3, Sphere} = AFRAME.THREE;
    const a = new Box3();
    const b = new Box3();
    const sphere = new Sphere();
    function bounds(mesh, box) {
      mesh.updateWorldMatrix(true, false);
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
    }
    let touching = false;
    let frame;
    function check() {
      if (!first.isConnected || !second.isConnected) return;
      frame = requestAnimationFrame(check);
      const one = first.getObject3D('mesh');
      const two = second.getObject3D('mesh');
      if (!one || !two) return;
      bounds(one, a);
      bounds(two, b);
      let contact = a.intersectsBox(b);
      if (contact && (first.localName === 'a-sphere' || second.localName === 'a-sphere')) {
        const ball = first.localName === 'a-sphere' ? a : b;
        ball.getCenter(sphere.center);
        sphere.radius = (ball.max.x - ball.min.x) / 2;
        contact = sphere.intersectsBox(ball === a ? b : a);
      }
      const entered = contact && !touching;
      touching = contact;
      if (entered) handler(first, second);
    }
    frame = requestAnimationFrame(check);
    return () => cancelAnimationFrame(frame);
  }

  window.VRTools = {
    events, on, jump, cancelJump, setColor, pulse, renderLamp,
    toggleState, getState, allActive, moveTo, reset, onCollision, push
  };
})();
