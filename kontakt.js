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

const submitButton = form.querySelector('button[type="submit"]');
const status = document.querySelector('#contact-status');
const confirmation = document.querySelector('#contact-confirmation');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (submitButton.disabled) return;

  submitButton.disabled = true;
  status.textContent = 'Ihre Nachricht wird gesendet …';

  try {
    const response = await fetch(form.action, {
      method: form.method,
      body: new FormData(form),
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw new Error('Form submission failed');

    form.reset();
    updateAdmissionFields();
    form.hidden = true;
    document.querySelector('#contact-intro').hidden = true;
    confirmation.hidden = false;
    confirmation.querySelector('h2').focus();
  } catch {
    status.textContent = 'Ihre Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut.';
  } finally {
    submitButton.disabled = false;
  }
});
