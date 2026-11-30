// Готові дії для A-Frame. Учнівський код використовує VRTools.jump().
(() => {
  const active = new WeakMap();
  function jump(figure, height = 1, duration = 350) {
    if (!figure?.object3D) throw new Error('VRTools.jump: фігуру не знайдено. Перевір її id.');
    if (!Number.isFinite(height) || height < 0 || !Number.isFinite(duration) || duration <= 0) {
      throw new Error('VRTools.jump: висота має бути невід’ємним числом, час — додатним числом у мс.');
    }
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
    restingScales.set(figure, {x, y, z});
    figure.setAttribute('animation__vrtoolspulse', {
      property: 'scale', from: `${x} ${y} ${z}`,
      to: `${1.2*x} ${1.2*y} ${1.2*z}`, dur: 700,
      loop: true, dir: 'alternate', easing: 'easeInOutSine'
    });
  }

  function renderLamp(figure, isOn, options = {}) {
    const {onColor = '#ffcb42', offColor = '#344450', pulsate = false} = options;
    setColor(figure, isOn ? onColor : offColor);
    pulse(figure, isOn && pulsate);
  }

  function cancelJump(figure) {
    active.get(figure)?.();
  }

  window.VRTools = {events, on, jump, cancelJump, setColor, pulse, renderLamp};
})();
