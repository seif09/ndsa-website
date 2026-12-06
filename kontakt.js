const form = document.querySelector('#contact');
const topic = form.elements.topic;
const admissionFields = document.querySelector('#admission-fields');

const requestedTopic = new URLSearchParams(window.location.search).get('thema');
if (['anmeldung', 'aufnahme'].includes(requestedTopic)) {
  topic.value = 'anmeldung';
}

function updateAdmissionFields() {
  const isAdmission = topic.value === 'anmeldung';
  admissionFields.hidden = !isAdmission;
  for (const input of admissionFields.querySelectorAll('input')) {
    input.disabled = !isAdmission;
  }
}

updateAdmissionFields();
topic.addEventListener('change', updateAdmissionFields);

const endpoint = form.getAttribute('action')?.trim();
if (endpoint) {
  form.querySelector('button[type="submit"]').disabled = false;
  document.querySelector('#contact-unavailable').hidden = true;
} else {
  form.addEventListener('submit', (event) => event.preventDefault());
}
