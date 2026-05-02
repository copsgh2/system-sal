<template>
  <nav class="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm">
    <div class="container">
      <router-link class="navbar-brand fw-bold" to="/">SYSTEM SAL.IT</router-link>
      <div class="navbar-nav ms-auto">
        <template v-if="!isLogged">
          <router-link class="nav-link" to="/login">Logowanie</router-link>
          <router-link class="nav-link text-white" to="/register">Rejestracja</router-link>
        </template>
        
        <template v-else>
          <router-link class="nav-link btn btn-primary text-white ms-lg-3 px-3" to="/dashboard">Mój Panel</router-link>
          <button @click="logout" class="btn btn-outline-danger ms-3">Wyloguj</button>
        </template>
      </div>
    </div>
  </nav>
  <div class="container mt-4">
    <router-view></router-view>
  </div>
</template>

<script setup>
import { ref, watchEffect } from 'vue';
import { useRouter, useRoute } from 'vue-router';

const router = useRouter();
const route = useRoute();
const isLogged = ref(false);

// Funkcja sprawdzająca na żywo czy istnieje token w pamięci przeglądarki
watchEffect(() => {
  // route.path wymusza odświeżenie sprawdzania przy każdej zmianie strony
  const path = route.path; 
  isLogged.value = !!localStorage.getItem('token');
});

const logout = () => {
  localStorage.removeItem('token'); // Usuwa klucz logowania
  isLogged.value = false;
  router.push('/login'); // Przekierowuje do logowania
};
</script>

<style>
@import 'bootstrap/dist/css/bootstrap.min.css';
body { background-color: #f4f7f6; }
</style>