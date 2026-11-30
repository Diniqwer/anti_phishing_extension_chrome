document.getElementById('scanBtn').addEventListener('click', async () => {
  const resultDiv = document.getElementById('result');
  const statusTitle = document.getElementById('statusTitle');
  const reasonsList = document.getElementById('reasonsList');

  // Obtener la pestaña activa
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (!tab || (!tab.url.includes('mail.google.com') && !tab.url.includes('outlook'))) {
    resultDiv.style.display = 'block';
    resultDiv.className = 'warning';
    statusTitle.textContent = 'Abre Gmail u Outlook primero.';
    reasonsList.innerHTML = '';
    return;
  }

  // Enviar mensaje a content.js
  chrome.tabs.sendMessage(tab.id, { action: 'scan_email' }, (response) => {
    if (chrome.runtime.lastError || !response) {
      resultDiv.style.display = 'block';
      resultDiv.className = 'warning';
      statusTitle.textContent = 'Recarga la página del correo e intenta de nuevo.';
      reasonsList.innerHTML = '';
      return;
    }

    resultDiv.style.display = 'block';
    reasonsList.innerHTML = '';

    if (response.score >= 50) {
      resultDiv.className = 'danger';
      statusTitle.textContent = `🚨 Alto Riesgo (${response.score}/100)`;
    } else if (response.score >= 20) {
      resultDiv.className = 'warning';
      statusTitle.textContent = `⚠️ Precaución (${response.score}/100)`;
    } else {
      resultDiv.className = 'safe';
      statusTitle.textContent = `✅ Parece seguro (${response.score}/100)`;
    }

    if (response.reasons.length === 0) {
      const li = document.createElement('li');
      li.textContent = 'No se detectaron patrones obvios de phishing.';
      reasonsList.appendChild(li);
    } else {
      response.reasons.forEach(reason => {
        const li = document.createElement('li');
        li.textContent = reason;
        reasonsList.appendChild(li);
      });
    }
  });
});