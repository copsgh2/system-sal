<template>
  <div class="row justify-content-center mt-5">
    <div class="col-md-6">
      <div class="card">
        <div class="card-body">
          <h3 class="card-title text-center mb-4">Logowanie</h3>
          <form @submit.prevent="loginUser">
            <div class="mb-3">
              <label>Email</label>
              <input v-model="form.email" type="email" class="form-control" required>
            </div>
            <div class="mb-3">
              <label>Hasło</label>
              <input v-model="form.password" type="password" class="form-control" required>
            </div>
            <button type="submit" class="btn btn-primary w-100">Zaloguj się</button>
            <div v-if="errorMessage" class="alert alert-danger mt-3">{{ errorMessage }}</div>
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
const errorMessage = ref('');
const router = useRouter();

const loginUser = async () => {
  try {
    const res = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form.value)
    });
    
    const data = await res.json();
    
    if (res.ok) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('userRole', data.role);
      router.push('/dashboard');
    } else {
      errorMessage.value = data.message;
    }
  } catch (error) {
    errorMessage.value = 'Błąd połączenia z serwerem API';
  }
};
</script>