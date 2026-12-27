(() => {
  function node(tag, value, attributes = {}) {
    const element = document.createElement(tag);
    if (value) element.textContent = value;
    for (const [name, attribute] of Object.entries(attributes)) element.setAttribute(name, attribute);
    return element;
  }

  window.ndsaStaff = {
    stages: ['Kindergarten', 'Grundschule', 'Mittelstufe', 'Oberstufe', 'Starter Plus'],
    categories: ['Veranstaltungen', 'Projekte', 'Ausflüge', 'Erfolge'],
    node,
    isPreview: location.hostname === '127.0.0.1' && location.port === '8765'
  };
})();

