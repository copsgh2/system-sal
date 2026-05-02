<template>
  <div class="row g-4 mt-2">
    <div class="col-lg-4">
      
      <div v-if="isLoggedIn" class="card shadow-sm border-0 p-4">
        <h4 class="fw-bold mb-4">{{ editId ? 'Edytuj rezerwację' : 'Zarezerwuj salę' }}</h4>
        
        <form @submit.prevent="save">
          <div class="mb-3">
            <label class="form-label">Wybierz salę</label>
            <select v-model="f.room_id" @change="calc" class="form-select" required>
              <option value="" disabled>-- Wybierz --</option>
              <option v-for="r in rooms" :key="r.id" :value="r.id">{{r.name}}</option>
            </select>
          </div>
          <div class="mb-3">
            <label class="form-label">Od</label>
            <input v-model="f.start_time" @change="calc" type="datetime-local" class="form-control" required>
          </div>
          <div class="mb-3">
            <label class="form-label">Do</label>
            <input v-model="f.end_time" @change="calc" type="datetime-local" class="form-control" required>
          </div>
          <div v-if="price > 0" class="alert alert-primary py-2 text-center">Koszt: <b>{{price}} zł</b></div>
          
          <button class="btn btn-primary w-100 fw-bold" :disabled="price <= 0">
            {{ editId ? 'ZAPISZ ZMIANY' : 'POTWIERDŹ' }}
          </button>
          
          <button v-if="editId" type="button" @click="cancelEdit" class="btn btn-secondary w-100 mt-2 fw-bold">
            ANULUJ EDYCJĘ
          </button>
        </form>
        <div v-if="msg" class="alert mt-3 py-2 text-center" :class="isErr ? 'alert-danger':'alert-success'">{{msg}}</div>
      </div>

      <div v-else class="card shadow-sm border-0 p-5 text-center bg-white">
        <div class="mb-3 text-warning">
          <svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8 1a2 2 0 0 1 2 2v4H6V3a2 2 0 0 1 2-2m3 6V3a3 3 0 0 0-6 0v4a2 2 0 0 0-2 2v5a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2"/>
          </svg>
        </div>
        <h5 class="fw-bold">Zarezerwuj salę</h5>
        <p class="text-muted small">Tylko zalogowani użytkownicy mogą dodawać rezerwacje do systemu.</p>
        <router-link to="/login" class="btn btn-primary btn-sm px-4 fw-bold">Zaloguj się teraz</router-link>
      </div>
    </div>

    <div class="col-lg-8">
      <div class="card shadow-sm border-0 p-4">
        <h4 class="fw-bold mb-4">Harmonogram wszystkich sal</h4>
        <div class="table-responsive">
          <table class="table table-hover align-middle">
            <thead class="table-dark">
              <tr>
                <th>Sala</th>
                <th>Termin</th>
                <th>Koszt</th>
                <th v-if="isLoggedIn" class="text-center">Akcja</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="res in list" :key="res.id">
                <td class="fw-bold text-primary">{{res.room_name}}</td>
                <td><small>{{fmt(res.start_time)}} - {{fmt(res.end_time)}}</small></td>
                <td>{{res.total_price}} zł</td>
                <td v-if="isLoggedIn" class="text-center text-nowrap">
                  <button @click="editReservation(res.id)" class="btn btn-sm btn-outline-primary me-2">Edytuj</button>
                  <button @click="del(res.id)" class="btn btn-sm btn-outline-danger">Usuń</button>
                </td>
              </tr>
              <tr v-if="list.length === 0">
                <td colspan="4" class="text-center py-4 text-muted">Brak rezerwacji w bazie.</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';

const f = ref({ room_id: '', start_time: '', end_time: '' });
const rooms = ref([]); 
const list = ref([]); 
const price = ref(0); 
const msg = ref(''); 
const isErr = ref(false);
const editId = ref(null); // Przechowuje ID rezerwacji, którą aktualnie edytujemy

const isLoggedIn = ref(!!localStorage.getItem('token'));

// Pomocnicza funkcja do formatowania dat z bazy (UTC) na format wymagany przez input type="datetime-local"
const toLocalDatetime = (dateStr) => {
  const d = new Date(dateStr);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const load = async () => {
  const rRes = await fetch('http://localhost:3000/api/rooms'); rooms.value = await rRes.json();
  const lRes = await fetch('http://localhost:3000/api/all-reservations'); list.value = await lRes.json();
};

const calc = () => {
  const s = new Date(f.value.start_time); const e = new Date(f.value.end_time);
  const room = rooms.value.find(x => x.id === f.value.room_id);
  if (e > s && room) price.value = Math.ceil((e - s) / 3600000) * room.price_per_hour;
  else price.value = 0;
};

const handleLogout = () => {
  localStorage.removeItem('token');
  isLoggedIn.value = false;
};

// NOWE: Funkcja pobierająca detale i ładująca je do formularza
const editReservation = async (id) => {
  msg.value = '';
  const res = await fetch(`http://localhost:3000/api/reservations/${id}`);
  const data = await res.json();
  
  if (res.ok) {
    editId.value = data.id;
    f.value.room_id = data.room_id;
    f.value.start_time = toLocalDatetime(data.start_time);
    f.value.end_time = toLocalDatetime(data.end_time);
    calc(); // Przelicz cenę dla załadowanych danych
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Przewiń ekran do formularza
  }
};

// NOWE: Anulowanie edycji
const cancelEdit = () => {
  editId.value = null;
  f.value = { room_id: '', start_time: '', end_time: '' };
  price.value = 0;
  msg.value = '';
};

// ZMODYFIKOWANE: Zapisuje nową ALBO aktualizuje istniejącą (POST vs PUT)
const save = async () => {
  if(!isLoggedIn.value) return;
  
  const url = editId.value 
    ? `http://localhost:3000/api/reservations/${editId.value}` 
    : 'http://localhost:3000/api/reservations';
    
  const method = editId.value ? 'PUT' : 'POST';

  const res = await fetch(url, {
    method: method,
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('token')}` },
    body: JSON.stringify({ ...f.value, total_price: price.value })
  });
  
  if (res.status === 401 || res.status === 403) {
    handleLogout(); 
    return;
  }
  
  const data = await res.json();
  msg.value = data.message;
  isErr.value = !res.ok;
  
  if (res.ok) { 
    load(); 
    cancelEdit(); // Czyści formularz po udanym zapisie
  }
};

const del = async (id) => {
  if(!isLoggedIn.value) return;
  if (!confirm('Na pewno usunąć?')) return;
  const res = await fetch(`http://localhost:3000/api/reservations/${id}`, {
    method: 'DELETE', headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
  });
  
  if (res.status === 401 || res.status === 403) {
    handleLogout();
    return;
  }
  load();
};

const fmt = (d) => new Date(d).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

onMounted(() => {
  isLoggedIn.value = !!localStorage.getItem('token');
  load();
});
</script>