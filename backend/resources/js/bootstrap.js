import axios from 'axios';
// Prepara las dependencias del cliente de Laravel
window.axios = axios;

window.axios.defaults.headers.common['X-Requested-With'] = 'XMLHttpRequest';
