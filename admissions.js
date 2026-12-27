(() => {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const actions = [...document.querySelectorAll('template[data-admission-start]')].map(template => {
    const container = template.parentElement;
    const link = template.content.firstElementChild.cloneNode(true);
    const disabled = container.querySelector('[data-admission-disabled]');
    const status = container.querySelector('[data-admission-status]');
    const { admissionStart: start, admissionEnd: end } = template.dataset;
    return { template, link, disabled, status, start, end };
  });
  if (!actions.length) return;

  function cairoDate() {
    const { year, month, day } = Object.fromEntries(
      formatter.formatToParts(new Date()).map(({ type, value }) => [type, value])
    );
    return `${year}-${month}-${day}`;
  }

  function refresh() {
    const today = cairoDate();
    for (const { template, link, disabled, status, start, end } of actions) {
      if (start <= today && (!end || today <= end)) {
        disabled?.remove();
        if (!link.isConnected) template.before(link);
        if (status) status.hidden = true;
      } else {
        link.remove();
        if (disabled && !disabled.isConnected) status.before(disabled);
        status.textContent = today < start ? 'Bewerbung noch nicht geöffnet' : 'Bewerbung geschlossen';
        status.hidden = false;
      }
    }
  }

  for (const { link } of actions) {
    link.addEventListener('click', event => {
      refresh();
      if (!link.isConnected) event.preventDefault();
    });
  }
  refresh();
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
  window.setInterval(refresh, 1000);
})();

