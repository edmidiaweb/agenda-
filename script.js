// SIMULAÇÃO: Lista de horários já agendados (agora inclui a data no formato ISO)
// fullDateTime: "YYYY-MM-DD HH:MM"
const bookedAppointments = [
    { fullDateTime: "2025-11-08 09:00", clientName: "João" }, // Horário de hoje
    { fullDateTime: "2025-11-09 10:30", clientName: "Pedro" }, // Horário de amanhã
];

// Configurações da Barbearia
const workingHours = {
    startHour: 9, // 9:00
    endHour: 18,  // 18:00
    intervalMinutes: 60 // Intervalo de 60 minutos entre agendamentos
};

// Elementos do DOM e Estado Global
let agendaEndDate = null; // A data final da agenda (null = apenas hoje por padrão)

const scheduleCalendarDiv = document.getElementById('schedule-calendar');
const agendaEndDateInput = document.getElementById('agenda-end-date');
const noTimesMessage = document.getElementById('no-times-message');
const bookingFormDiv = document.getElementById('booking-form');
const selectedTimeSpan = document.getElementById('selected-time');
const appointmentForm = document.getElementById('appointment-form');
const confirmationMessageDiv = document.getElementById('confirmation-message');

let selectedTime = null; // Data e hora completa do slot selecionado

/**
 * 💡 Barbeiro: Define a data final da agenda e atualiza a visualização.
 */
window.updateScheduleRange = function() {
    const dateValue = agendaEndDateInput.value;
    if (dateValue) {
        // Cria um objeto Date para a data final e garante que a agenda inclui o dia inteiro.
        agendaEndDate = new Date(dateValue);
        agendaEndDate.setHours(23, 59, 59, 999); 

        // Validação básica para evitar datas passadas
        if (agendaEndDate < new Date()) {
            alert("A data final da agenda deve ser hoje ou no futuro.");
            agendaEndDate = null;
        }
    } else {
        agendaEndDate = null;
    }
    
    // Gera e exibe a nova agenda
    generateScheduleDays();
}

/**
 * Gera uma string de data formatada (ex: Sábado, 8 de Novembro)
 */
function formatDate(date) {
    const today = new Date().toDateString();
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    let prefix = '';
    if (date.toDateString() === today) {
        prefix = 'Hoje, ';
    } else if (date.toDateString() === tomorrow.toDateString()) {
        prefix = 'Amanhã, ';
    }

    return prefix + date.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
}

/**
 * Gera e exibe o calendário de dias com horários disponíveis.
 */
function generateScheduleDays() {
    scheduleCalendarDiv.innerHTML = '';
    const today = new Date();
    today.setHours(0, 0, 0, 0); 
    let hasAvailableSlots = false;

    // A agenda vai de hoje até agendaEndDate (ou apenas hoje se não configurada)
    const maxDate = agendaEndDate || today;

    let currentDate = new Date();
    currentDate.setHours(0, 0, 0, 0); // Começa de hoje à meia-noite

    let dayCount = 0;

    // Loop pelos dias, começando de hoje, até a data final configurada
    // Limita a 30 dias para evitar excesso de renderização
    while (currentDate.getTime() <= maxDate.getTime() && dayCount < 30) { 
        
        const dayContainer = document.createElement('div');
        dayContainer.classList.add('day-schedule');
        
        const dayTitle = document.createElement('h3');
        dayTitle.textContent = formatDate(currentDate);
        dayContainer.appendChild(dayTitle);
        
        const timeSlotsContainer = document.createElement('div');
        timeSlotsContainer.classList.add('time-slots');
        
        let dayHasSlots = false;
        
        // Loop pelos horários de trabalho
        for (let h = workingHours.startHour; h < workingHours.endHour; h++) {
            for (let m = 0; m < 60; m += workingHours.intervalMinutes) {
                const hourString = String(h).padStart(2, '0');
                const minuteString = String(m).padStart(2, '0');
                const timeSlot = `${hourString}:${minuteString}`;
                
                // Cria a data e hora exata do slot para comparação
                const slotDateTime = new Date(currentDate);
                slotDateTime.setHours(h, m, 0, 0);

                const isToday = currentDate.toDateString() === new Date().toDateString();
                const now = new Date();
                
                // 1. Verificar se o horário já passou (APENAS para o dia atual)
                const timePassed = isToday && (slotDateTime.getTime() <= now.getTime());

                // Formato de string padronizado para check de agendamento (YYYY-MM-DD HH:MM)
                const fullDateTimeSlot = slotDateTime.toISOString().split('T')[0] + ' ' + timeSlot; 
                
                // 2. Verificar se o horário está agendado
                const isBooked = bookedAppointments.some(appt => appt.fullDateTime === fullDateTimeSlot);

                if (!timePassed && !isBooked) {
                    dayHasSlots = true;
                    hasAvailableSlots = true;
                    
                    const slotElement = document.createElement('div');
                    slotElement.classList.add('time-slot');
                    slotElement.textContent = timeSlot;
                    slotElement.dataset.fullDateTime = fullDateTimeSlot; 
                    
                    slotElement.addEventListener('click', handleTimeSelection);

                    timeSlotsContainer.appendChild(slotElement);
                } else if (isBooked) {
                    const bookedElement = document.createElement('div');
                    bookedElement.classList.add('time-slot', 'booked');
                    bookedElement.textContent = timeSlot;
                    timeSlotsContainer.appendChild(bookedElement);
                }
            }
        }
        
        dayContainer.appendChild(timeSlotsContainer);
        scheduleCalendarDiv.appendChild(dayContainer);

        // Se o dia não tem slots disponíveis, exibe uma mensagem
        if (!dayHasSlots) {
            const msg = document.createElement('p');
            msg.textContent = "Dia lotado ou fora do horário de corte.";
            dayContainer.appendChild(msg);
        }

        // Passa para o próximo dia
        currentDate.setDate(currentDate.getDate() + 1);
        dayCount++;
    }

    // Exibir mensagem se não houver horários disponíveis em todo o período
    if (!hasAvailableSlots) {
        noTimesMessage.classList.remove('hidden');
    } else {
        noTimesMessage.classList.add('hidden');
    }
}

/**
 * Lida com a seleção de um horário pelo usuário.
 */
function handleTimeSelection(event) {
    document.querySelectorAll('.time-slot').forEach(slot => {
        slot.classList.remove('selected');
    });

    event.target.classList.add('selected');
    selectedTime = event.target.dataset.fullDateTime; 
    
    // Formata para exibição
    const dateObj = new Date(selectedTime);
    const timeString = dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const dateString = dateObj.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    
    selectedTimeSpan.textContent = `${dateString} às ${timeString}`;
    
    // Esconde o calendário, exibe o formulário
    document.getElementById('schedule-calendar').classList.add('hidden');
    document.getElementById('booking-form').classList.remove('hidden');
}

/**
 * Lida com o envio do formulário de agendamento.
 */
appointmentForm.addEventListener('submit', function(event) {
    event.preventDefault(); 

    const clientName = document.getElementById('client-name').value;
    const clientPhone = document.getElementById('client-phone').value;
    
    if (selectedTime) {
        // 1. Adicionar o novo agendamento à lista (simulada)
        bookedAppointments.push({
            fullDateTime: selectedTime,
            clientName: clientName,
            clientPhone: clientPhone
        });

        // 2. Simulação da lista atualizada para WhatsApp
        // A lista é ordenada por data/hora para ser útil ao barbeiro.
        const updatedList = bookedAppointments
            .sort((a, b) => new Date(a.fullDateTime) - new Date(b.fullDateTime))
            .map(appt => {
                const d = new Date(appt.fullDateTime);
                const time = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
                const date = d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'numeric' });
                return `${date} ${time} - ${appt.clientName} (Tel: ${appt.clientPhone || 'N/A'})`;
            })
            .join('\n');

        console.log(`\n--- SIMULAÇÃO DE MENSAGEM WHATSAPP PARA O BARBEIRO ---\nAgenda Atualizada:\n\n${updatedList}\n--------------------------`);

        // 3. Exibir mensagem de confirmação
        bookingFormDiv.classList.add('hidden');
        confirmationMessageDiv.classList.remove('hidden');
        
        // Redefinir a UI após a confirmação
        setTimeout(() => {
            confirmationMessageDiv.classList.add('hidden');
            document.getElementById('schedule-calendar').classList.remove('hidden');
            document.getElementById('client-name').value = '';
            document.getElementById('client-phone').value = '';
            selectedTime = null;
            generateScheduleDays(); // Regenera a agenda para remover o horário recém-agendado
        }, 5000); 

    } else {
        alert("Por favor, selecione um horário disponível.");
    }
});

// Inicializa a exibição (apenas para hoje por padrão)
generateScheduleDays();