// =========================================================
// ESTADO GLOBAL DE LA APLICACIÓN VIAJASUR
// =========================================================
const state = {
  segment: 'frecuente', // 'frecuente' | 'universitario' | 'comerciante'
  dni: '72849103',
  origin: 'Arequipa',
  destination: 'Cusco',
  date: '',
  cargoWeight: 40, // Solo para segmento comerciante (kg)
  selectedTrip: null,
  selectedSeat: null,
  uniCode: '',
  bookingCode: 'VS-90412',
  notifications: [
    {
      title: 'Puerta de embarque asignada',
      text: 'Tu unidad ViajaSur abordará en el Andén 4. Preséntate 20 min antes.',
      time: 'Hace 5 min'
    },
    {
      title: 'Recordatorio de documentación',
      text: 'Ten listo tu DNI y comprobante digital en pantalla.',
      time: 'Hace 20 min'
    }
  ]
};

// Base de datos simulada de horarios y tarifas base
const TRIPS_DB = [
  {
    id: 1,
    company: 'ViajaSur Express',
    departure: '08:00 AM',
    arrival: '06:00 PM',
    basePrice: 90,
    maxCargoKg: 60,
    cargoRatePerKg: 0.85,
    promoDiscount: 0.20, // 20% pasajero frecuente
    uniAllowed: true,
    occupiedSeats: [2, 5, 6, 11, 14]
  },
  {
    id: 2,
    company: 'ViajaSur Cargo & Bus',
    departure: '02:30 PM',
    arrival: '12:30 AM',
    basePrice: 80,
    maxCargoKg: 120,
    cargoRatePerKg: 0.70,
    promoDiscount: 0.15,
    uniAllowed: true,
    occupiedSeats: [1, 3, 8, 9, 15]
  },
  {
    id: 3,
    company: 'ViajaSur Nocturno VIP',
    departure: '09:45 PM',
    arrival: '07:15 AM',
    basePrice: 110,
    maxCargoKg: 35,
    cargoRatePerKg: 1.10,
    promoDiscount: 0.25,
    uniAllowed: false, // Horario sin tarifa universitaria
    occupiedSeats: [4, 7, 10, 12]
  }
];

// Inicializar fecha por defecto
document.addEventListener('DOMContentLoaded', () => {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('travelDate').value = today;
  state.date = today;
  renderNotifications();
});

// =========================================================
// NAVEGACIÓN Y CONTROL DE FLUJO (USER FLOW)
// =========================================================
function navigateTo(screenName) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`screen-${screenName}`);
  if (target) target.classList.add('active');

  // Actualizar barra inferior
  document.querySelectorAll('.nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.target === screenName);
  });

  // Actualizar Stepper superior
  const stepMap = {
    inicio: 'inicio',
    busqueda: 'busqueda',
    compra: 'compra',
    verificacion: 'verificacion',
    confirmacion: 'comprobante',
    comprobante: 'comprobante'
  };
  const currentStep = stepMap[screenName];
  if (currentStep) {
    document.querySelectorAll('.step').forEach(st => {
      st.classList.toggle('active', st.dataset.step === currentStep);
    });
  }
}

// 1. INICIO DE SESIÓN
function selectSegment(segment, btnElement) {
  state.segment = segment;
  document.querySelectorAll('.seg-option').forEach(b => b.classList.remove('active'));
  btnElement.classList.add('active');
}

function login() {
  const dniInput = document.getElementById('loginDni').value.trim();
  if (dniInput.length < 8) {
    alert('Por favor ingresa un DNI válido de 8 dígitos.');
    return;
  }
  state.dni = dniInput;

  document.getElementById('appHeader').style.display = 'block';
  document.getElementById('bottomNav').style.display = 'flex';
  document.getElementById('profileDni').textContent = state.dni;
  document.getElementById('profileSegmentSwitch').value = state.segment;

  updateSegmentUI();
  navigateTo('inicio');
}

function logout() {
  document.getElementById('appHeader').style.display = 'none';
  document.getElementById('bottomNav').style.display = 'none';
  navigateTo('login');
}

function switchSegmentFromProfile(newSegment) {
  state.segment = newSegment;
  updateSegmentUI();
  if (document.getElementById('screen-busqueda').classList.contains('active')) {
    renderSearchScreen();
  }
}

function updateSegmentUI() {
  const labels = {
    frecuente: '⭐ Pasajero Frecuente',
    universitario: '🎓 Pasajero Universitario',
    comerciante: '📦 Pasajero Comerciante'
  };
  const subtexts = {
    frecuente: 'Tienes 450 puntos acumulados y promociones activas hoy.',
    universitario: 'Beneficio Medio Pasaje (50% dto.) habilitado con carné vigente.',
    comerciante: 'Filtra unidades según el peso máximo de tu mercadería en bodega.'
  };

  document.getElementById('headerSegmentBadge').textContent = labels[state.segment];
  document.getElementById('profileSegment').textContent = labels[state.segment];
  document.getElementById('welcomeSubtext').textContent = subtexts[state.segment];
}

// 2. INICIO -> BÚSQUEDA
function quickSearch(origin, dest) {
  document.getElementById('originSelect').value = origin;
  document.getElementById('destSelect').value = dest;
  goToSearch();
}

function goToSearch() {
  state.origin = document.getElementById('originSelect').value;
  state.destination = document.getElementById('destSelect').value;
  state.date = document.getElementById('travelDate').value;

  if (state.origin === state.destination) {
    alert('El origen y el destino no pueden ser iguales.');
    return;
  }

  document.getElementById('searchRouteTitle').textContent = `${state.origin} ➔ ${state.destination}`;
  renderSearchScreen();
  navigateTo('busqueda');
}

// =========================================================
// 3. PANTALLA DE BÚSQUEDA DIFERENCIADA POR SEGMENTO
// =========================================================
function renderSearchScreen() {
  const filterBox = document.getElementById('segmentFilterBox');
  const tripsList = document.getElementById('tripsList');
  tripsList.innerHTML = '';

  // Panel superior específico según el segmento
  if (state.segment === 'frecuente') {
    filterBox.innerHTML = `
      <strong>⭐ Beneficios Pasajero Frecuente</strong>
      <p style="font-size:0.82rem; margin-top:4px;">
        Tarifas con descuentos promocionales exclusivos + acumulación doble de puntos ViajaSur.
      </p>
    `;
  } else if (state.segment === 'universitario') {
    filterBox.innerHTML = `
      <strong>🎓 Tarifa Universitaria (50% Dto.)</strong>
      <p style="font-size:0.82rem; margin-top:4px;">
        Aplica en salidas habilitadas presentando <strong>carné universitario físico y digital</strong>.
      </p>
    `;
  } else if (state.segment === 'comerciante') {
    filterBox.innerHTML = `
      <strong>📦 Filtro de Carga para Comerciantes</strong>
      <p style="font-size:0.82rem; margin-top:4px;">
        Peso de mercadería a transportar: <strong><span id="weightLabel">${state.cargoWeight}</span> kg</strong>
      </p>
      <input type="range" min="10" max="120" step="5" value="${state.cargoWeight}"
             style="width:100%; margin-top:6px;"
             oninput="updateCargoWeight(this.value)" />
    `;
  }

  // Renderizar tarjetas de viaje adaptadas
  TRIPS_DB.forEach(trip => {
    let finalPrice = trip.basePrice;
    let badgeHTML = '';
    let extraDetailHTML = '';
    let disabledCard = false;

    if (state.segment === 'frecuente') {
      finalPrice = Math.round(trip.basePrice * (1 - trip.promoDiscount));
      badgeHTML = `<span class="tag-green">-${trip.promoDiscount * 100}% PROMO VIP</span>`;
      extraDetailHTML = `🎁 Acumulas +${finalPrice * 2} pts ViajaSur`;
    } else if (state.segment === 'universitario') {
      if (trip.uniAllowed) {
        finalPrice = Math.round(trip.basePrice * 0.5);
        badgeHTML = `<span class="tag-green">50% MEDIO PASAJE</span>`;
        extraDetailHTML = `🪪 Requiere Carné Universitario físico + digital`;
      } else {
        badgeHTML = `<span class="tag-blue">Tarifa Regular</span>`;
        extraDetailHTML = `⚠️ Horario nocturno sin cupo universitario`;
      }
    } else if (state.segment === 'comerciante') {
      const cargoCost = Math.round(state.cargoWeight * trip.cargoRatePerKg);
      finalPrice = trip.basePrice + cargoCost;
      if (state.cargoWeight > trip.maxCargoKg) {
        disabledCard = true;
        badgeHTML = `<span style="color:#EF4444; font-size:0.75rem; font-weight:700;">Excede límite (${trip.maxCargoKg} kg)</span>`;
      } else {
        badgeHTML = `<span class="tag-green">Soporta hasta ${trip.maxCargoKg} kg</span>`;
      }
      extraDetailHTML = `⚖️ Bodega: ${state.cargoWeight} kg | Precio promedio: <strong>S/ ${trip.cargoRatePerKg.toFixed(2)}/kg</strong>`;
    }

    const card = document.createElement('div');
    card.className = 'trip-card';
    if (disabledCard) card.style.opacity = '0.55';

    card.innerHTML = `
      <div class="trip-header">
        <div>
          <strong>${trip.company}</strong>
          <div style="margin-top:4px;">${badgeHTML}</div>
        </div>
        <div class="trip-price">
          ${finalPrice < trip.basePrice ? `<span class="old-price">S/ ${trip.basePrice}</span>` : ''}
          S/ ${finalPrice}
        </div>
      </div>
      <div class="trip-meta">
        🕒 Salida: <strong>${trip.departure}</strong> • Llegada: ${trip.arrival}<br/>
        ${extraDetailHTML}
      </div>
      <button class="btn-primary" ${disabledCard ? 'disabled' : ''}
              onclick="selectTrip(${trip.id}, ${finalPrice})">
        ${disabledCard ? 'Capacidad de carga insuficiente' : 'Seleccionar Horario'}
      </button>
    `;
    tripsList.appendChild(card);
  });
}

function updateCargoWeight(val) {
  state.cargoWeight = parseInt(val, 10);
  renderSearchScreen();
}

// =========================================================
// 4. COMPRA Y SELECCIÓN DE ASIENTO
// =========================================================
function selectTrip(tripId, finalPrice) {
  const trip = TRIPS_DB.find(t => t.id === tripId);
  state.selectedTrip = { ...trip, finalPrice };
  state.selectedSeat = null;

  document.getElementById('selectedTripSummary').innerHTML = `
    <strong>${trip.company}</strong> (${state.origin} ➔ ${state.destination})<br/>
    <span style="font-size:0.85rem; color:#64748B;">Salida: ${trip.departure} | Total estimado: <strong>S/ ${finalPrice}</strong></span>
  `;

  // Mostrar validación universitaria solo si corresponde
  const uniBox = document.getElementById('uniVerificationBox');
  uniBox.style.display = (state.segment === 'universitario' && trip.uniAllowed) ? 'block' : 'none';

  renderBusSeats(trip.occupiedSeats);
  validatePurchaseReady();
  navigateTo('compra');
}

function renderBusSeats(occupiedSeats) {
  const grid = document.getElementById('busSeatsGrid');
  grid.innerHTML = '';

  for (let i = 1; i <= 16; i++) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = i < 10 ? `0${i}` : i;
    btn.className = 'seat-btn';

    if (occupiedSeats.includes(i)) {
      btn.classList.add('occupied');
      btn.disabled = true;
    } else {
      btn.onclick = () => {
        state.selectedSeat = i;
        document.querySelectorAll('.seat-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');
        document.getElementById('seatFeedback').textContent = `Asiento #${btn.textContent} seleccionado.`;
        validatePurchaseReady();
      };
    }
    grid.appendChild(btn);
  }
}

// Prevención de errores: habilitar botón solo cuando se cumplan requisitos
function validatePurchaseReady() {
  const btn = document.getElementById('btnContinueBuy');
  if (!state.selectedSeat) {
    btn.disabled = true;
    return;
  }

  if (state.segment === 'universitario' && state.selectedTrip.uniAllowed) {
    const code = document.getElementById('uniCodeInput').value.trim();
    const physicalOk = document.getElementById('uniPhysicalCheck').checked;
    state.uniCode = code;
    btn.disabled = !(code.length >= 5 && physicalOk);
    return;
  }

  btn.disabled = false;
}

// =========================================================
// 5, 6 y 7. VERIFICACIÓN, CONFIRMACIÓN Y COMPROBANTE
// =========================================================
function goToVerification() {
  const t = state.selectedTrip;
  let segmentDetail = '';

  if (state.segment === 'frecuente') {
    segmentDetail = `<p><strong>Beneficio aplicado:</strong> Tarifa Promocional Pasajero Frecuente</p>`;
  } else if (state.segment === 'universitario') {
    segmentDetail = `<p><strong>Carné Universitario Digital:</strong> ${state.uniCode} (Presentar físico al abordar)</p>`;
  } else if (state.segment === 'comerciante') {
    segmentDetail = `<p><strong>Carga declarada en bodega:</strong> ${state.cargoWeight} kg (Prom. S/ ${t.cargoRatePerKg.toFixed(2)}/kg)</p>`;
  }

  document.getElementById('verificationDetails').innerHTML = `
    <p><strong>Ruta:</strong> ${state.origin} ➔ ${state.destination}</p>
    <p><strong>Empresa:</strong> ${t.company} (${t.departure})</p>
    <p><strong>Asiento:</strong> #${state.selectedSeat}</p>
    <p><strong>Pasajero DNI:</strong> ${state.dni}</p>
    ${segmentDetail}
    <hr style="margin:10px 0; border:0; border-top:1px solid #CBD5E1;" />
    <p style="font-size:1.1rem; color:#0F4C81;"><strong>Total a Pagar: S/ ${t.finalPrice}.00</strong></p>
  `;
  navigateTo('verificacion');
}

function confirmPurchase() {
  state.bookingCode = 'VS-' + Math.floor(10000 + Math.random() * 90000);
  document.getElementById('bookingCode').textContent = state.bookingCode;

  // Agregar notificación automática
  state.notifications.unshift({
    title: `Boleto emitido (${state.bookingCode})`,
    text: `Asiento #${state.selectedSeat} confirmado para ${state.origin} ➔ ${state.destination}.`,
    time: 'Ahora'
  });
  renderNotifications();
  renderDigitalTicket();
  navigateTo('confirmacion');
}

function renderDigitalTicket() {
  const t = state.selectedTrip;
  if (!t) {
    document.getElementById('digitalTicket').innerHTML = '<p>Aún no tienes boletos emitidos.</p>';
    return;
  }

  let extraTicketInfo = '';
  if (state.segment === 'universitario') {
    extraTicketInfo = `<p><strong>Comprobante Universitario:</strong> Carné #${state.uniCode} + Físico obligatorio</p>`;
  } else if (state.segment === 'comerciante') {
    extraTicketInfo = `<p><strong>Ticket de Bodega:</strong> ${state.cargoWeight} kg autorizados</p>`;
  }

  document.getElementById('digitalTicket').innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center;">
      <strong style="color:#0F4C81; font-size:1.1rem;">VIAJASUR E-TICKET</strong>
      <span class="tag-green">PAGADO</span>
    </div>
    <hr style="margin:10px 0; border:0; border-top:1px dashed #94A3B8;" />
    <p><strong>Código:</strong> ${state.bookingCode}</p>
    <p><strong>Ruta:</strong> ${state.origin} ➔ ${state.destination}</p>
    <p><strong>Fecha y Hora:</strong> ${state.date} - ${t.departure}</p>
    <p><strong>Asiento:</strong> #${state.selectedSeat}</p>
    <p><strong>DNI Pasajero:</strong> ${state.dni}</p>
    ${extraTicketInfo}
    <p><strong>Importe Total:</strong> S/ ${t.finalPrice}.00</p>
    <div class="qr-box">
      [ |||| || ||| |||| ||| ]<br/>
      QR DE EMBARQUE DIGITAL
    </div>
  `;
}

// =========================================================
// 8 y 9. NOTIFICACIONES Y ACCESIBILIDAD
// =========================================================
function renderNotifications() {
  const list = document.getElementById('notificationsList');
  document.getElementById('notifCount').textContent = state.notifications.length;
  list.innerHTML = state.notifications.map(n => `
    <div class="card">
      <div style="display:flex; justify-content:space-between;">
        <strong style="color:#0F4C81;">${n.title}</strong>
        <small style="color:#64748B;">${n.time}</small>
      </div>
      <p style="font-size:0.85rem; margin-top:5px;">${n.text}</p>
    </div>
  `).join('');
}

function toggleAccessibility() {
  const frame = document.getElementById('appFrame');
  const large = document.getElementById('toggleLargeText').checked;
  const contrast = document.getElementById('toggleHighContrast').checked;

  frame.classList.toggle('large-text', large);
  frame.classList.toggle('high-contrast', contrast);
}