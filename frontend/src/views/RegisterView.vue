<template>
  <div class="row justify-content-center mt-5">
    <div class="col-md-6">
      <div class="card">
        <div class="card-body">
          <h3 class="card-title text-center mb-4">Rejestracja</h3>
          <form @submit.prevent="registerUser">
            <div class="mb-3">
              <label>Email</label>
              <input v-model="form.email" type="email" class="form-control" required>
            </div>
            <div class="mb-3">
              <label>Hasło</label>
              <input v-model="form.password" type="password" class="form-control" required>
            </div>
            <button type="submit" class="btn btn-success w-100">Załóż konto</button>
            
            <div v-if="message" :class="['alert', isError ? 'alert-danger' : 'alert-success', 'mt-3']">
              {{ message }}
            </div>
            
            <div class="text-center mt-3">
              <router-link to="/login">Masz już konto? Zaloguj się</router-link>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';

const form = ref({ email: '', password: '' });
const message = ref('');
const isError = ref(false);
const router = useRouter();

const registerUser = async () => {
  try {
    const res = await fetch('http://localhost:3000/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value)
    });
    
    const data = await res.json();
    
    if (res.ok) {
      isError.value = false;
      message.value = 'Konto założone pomyślnie! Za 3 sekundy przeniosę Cię do logowania...';
      
      // Automatyczne przekierowanie do logowania po 3 sekundach
      setTimeout(() => {
        router.push('/login');
      }, 3000);
    } else {
      isError.value = true;
      message.value = data.error || data.message || 'Błąd rejestracji';
    }
  } catch (error) {
    isError.value = true;
    message.value = 'Błąd połączenia z serwerem API';
  }
};
</script>