(() => {
  const modal = document.getElementById("reservation-modal");
  const nameInput = document.getElementById("guest-name");
  const selectedSeatLabel = document.getElementById("selected-seat");
  const errorBox = document.getElementById("modal-error");
  const confirmButton = document.getElementById("confirm-reservation");
  const status = document.getElementById("sync-status");
  const setupHint = document.getElementById("setup-hint");
  const seatButtons = [...document.querySelectorAll(".seat[data-seat]")];

  let selectedSeat = null;
  let reservations = new Map();
  let supabase = null;
  let channel = null;

  const isConfigured = window.SUPABASE_URL &&
    window.SUPABASE_ANON_KEY &&
    !window.SUPABASE_URL.includes("COLE_AQUI") &&
    !window.SUPABASE_ANON_KEY.includes("COLE_AQUI");

  function renderSeats() {
    seatButtons.forEach(button => {
      const id = Number(button.dataset.seat);
      const guest = reservations.get(id);
      const name = button.querySelector(".seat-name");
      const number = button.querySelector(".seat-number");
      if (guest) {
        button.classList.add("taken");
        button.disabled = true;
        name.textContent = guest;
        number.textContent = "";
        button.setAttribute("aria-label", `Assento ${id} reservado por ${guest}`);
      } else {
        button.classList.remove("taken");
        button.disabled = false;
        name.textContent = "";
        number.textContent = String(id).padStart(2, "0");
        button.setAttribute("aria-label", `Assento ${id} disponível`);
      }
    });
  }

  function openModal(id) {
    if (reservations.has(id)) return;
    selectedSeat = id;
    selectedSeatLabel.textContent = String(id).padStart(2, "0");
    nameInput.value = "";
    errorBox.textContent = "";
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    setTimeout(() => nameInput.focus(), 50);
  }

  function closeModal() {
    modal.hidden = true;
    document.body.style.overflow = "";
    selectedSeat = null;
  }

  seatButtons.forEach(button => {
    button.addEventListener("click", () => openModal(Number(button.dataset.seat)));
  });

  document.getElementById("modal-close").addEventListener("click", closeModal);
  document.getElementById("cancel-reservation").addEventListener("click", closeModal);
  modal.addEventListener("click", event => {
    if (event.target === modal) closeModal();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) closeModal();
  });

  function showSetupMode() {
    status.textContent = "Modo de demonstração: as reservas ainda não estão sincronizadas.";
    setupHint.hidden = false;
    // Demonstração local para permitir testar o mapa antes da configuração.
    const demo = JSON.parse(localStorage.getItem("rpg-sol-demo-reservations") || "{}");
    Object.entries(demo).forEach(([id, name]) => reservations.set(Number(id), name));
    renderSeats();
  }

  async function initSupabase() {
    if (!isConfigured || !window.supabase) {
      showSetupMode();
      return;
    }

    try {
      supabase = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
      const { data, error } = await supabase.from("reservations").select("seat_id, guest_name");
      if (error) throw error;
      reservations.clear();
      data.forEach(row => reservations.set(Number(row.seat_id), row.guest_name));
      renderSeats();
      status.textContent = "Reservas sincronizadas. As alterações aparecem para todos.";
      channel = supabase.channel("public-reservations")
        .on("postgres_changes", { event: "*", schema: "public", table: "reservations" }, payload => {
          if (payload.eventType === "INSERT" || payload.eventType === "UPDATE") {
            reservations.set(Number(payload.new.seat_id), payload.new.guest_name);
          } else if (payload.eventType === "DELETE") {
            reservations.delete(Number(payload.old.seat_id));
          }
          renderSeats();
        })
        .subscribe((state) => {
          if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") {
            status.textContent = "Não foi possível manter a atualização ao vivo. Recarregue a página.";
          }
        });
    } catch (error) {
      console.error(error);
      status.textContent = "Não foi possível carregar as reservas. Verifique a configuração do Supabase.";
      setupHint.hidden = false;
    }
  }

  confirmButton.addEventListener("click", async () => {
    const guestName = nameInput.value.trim().replace(/\s+/g, " ");
    if (!guestName) {
      errorBox.textContent = "Digite seu nome para continuar.";
      nameInput.focus();
      return;
    }
    if (guestName.length > 24) {
      errorBox.textContent = "Use um nome com até 24 caracteres.";
      return;
    }
    if (selectedSeat === null) return;
    if (reservations.has(selectedSeat)) {
      errorBox.textContent = "Esse lugar acabou de ser reservado por outra pessoa. Escolha outro.";
      renderSeats();
      return;
    }

    confirmButton.disabled = true;
    confirmButton.textContent = "Salvando…";
    errorBox.textContent = "";

    try {
      if (supabase) {
        // A chave primária seat_id impede duas reservas simultâneas do mesmo lugar.
        const { error } = await supabase.from("reservations").insert({
          seat_id: selectedSeat,
          guest_name: guestName
        });
        if (error) {
          if (error.code === "23505") throw new Error("Esse assento acabou de ser reservado. Escolha outro.");
          throw error;
        }
        reservations.set(selectedSeat, guestName);
      } else {
        reservations.set(selectedSeat, guestName);
        const demo = Object.fromEntries(reservations);
        localStorage.setItem("rpg-sol-demo-reservations", JSON.stringify(demo));
      }
      renderSeats();
      closeModal();
    } catch (error) {
      console.error(error);
      errorBox.textContent = error.message || "Não foi possível concluir a reserva. Tente novamente.";
    } finally {
      confirmButton.disabled = false;
      confirmButton.textContent = "Confirmar lugar";
    }
  });

  window.addEventListener("beforeunload", () => {
    if (supabase && channel) supabase.removeChannel(channel);
  });

  renderSeats();
  initSupabase();
})();
