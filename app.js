document.addEventListener('DOMContentLoaded', () => {

    // --- ELEMENTOS DEL DOM ---
    const usernameInput = document.getElementById('usernameInput');
    const saveProfileBtn = document.getElementById('saveProfileBtn');
    const profilePicInput = document.getElementById('profilePicInput');
    const profilePicPreview = document.getElementById('profilePicPreview');
    const tweetForm = document.getElementById('tweetForm');
    const tweetInput = document.getElementById('tweetInput');
    const addImageBtn = document.getElementById('addImageBtn');
    const tweetImageInput = document.getElementById('tweetImageInput');
    const imagePreview = document.getElementById('imagePreview');
    const timeline = document.getElementById('timeline');

    // Nuevos selectores para la gestión de perfiles
    const profileSelector = document.getElementById('profileSelector');
    const newProfileBtn = document.getElementById('newProfileBtn');

    // --- VARIABLES GLOBALES ---
    let activeProfile = {};
    let profilesList = []; // Aquí guardaremos todos los perfiles
    let tweets = [];
    let tweetImageBase64 = null;
    let tempProfilePicBase64 = null; // Para la foto de perfil temporal

    // --- LÓGICA DE GESTIÓN DE PERFILES ---

    const loadProfiles = () => {
        // Cargar la lista completa de perfiles
        const savedProfiles = JSON.parse(localStorage.getItem('twitter_profiles_list')) || [];
        profilesList = savedProfiles;

        // Cargar el nombre del último perfil activo
        const activeUsername = localStorage.getItem('twitter_active_profile_username');
        
        // Encontrar el objeto del perfil activo o usar el primero de la lista
        activeProfile = profilesList.find(p => p.username === activeUsername) || profilesList[0] || {};

        populateProfileSelector();
        displayProfile(activeProfile);
    };

    const displayProfile = (profile) => {
        if (profile && profile.username) {
            usernameInput.value = profile.username;
            profilePicPreview.src = profile.picture || 'https://via.placeholder.com/100';
            profileSelector.value = profile.username;
            usernameInput.disabled = true; // Deshabilitar para no cambiar nombre a perfiles existentes
        } else {
            // Estado para crear un nuevo perfil
            usernameInput.value = '';
            profilePicPreview.src = 'https://via.placeholder.com/100';
            usernameInput.disabled = false;
            usernameInput.placeholder = 'Nombre de usuario único';
        }
        tempProfilePicBase64 = null; // Limpiar la foto temporal
    };

    const populateProfileSelector = () => {
        profileSelector.innerHTML = ''; // Limpiar el selector
        if (profilesList.length === 0) {
            profileSelector.innerHTML = '<option>Crea un perfil para empezar</option>';
            return;
        }
        profilesList.forEach(p => {
            const option = document.createElement('option');
            option.value = p.username;
            option.textContent = p.username;
            profileSelector.appendChild(option);
        });
    };

    const saveProfile = () => {
        const username = usernameInput.value.trim();
        if (!username) {
            alert('El nombre de usuario no puede estar vacío.');
            return;
        }

        let existingProfile = profilesList.find(p => p.username === username);

        if (existingProfile) { // Actualizar perfil existente
            existingProfile.picture = tempProfilePicBase64 || existingProfile.picture;
        } else { // Crear nuevo perfil
            const newProfile = {
                username: username,
                picture: tempProfilePicBase64 || 'https://via.placeholder.com/100'
            };
            profilesList.push(newProfile);
            existingProfile = newProfile;
        }

        activeProfile = existingProfile;
        
        // Guardar todo en localStorage
        localStorage.setItem('twitter_profiles_list', JSON.stringify(profilesList));
        localStorage.setItem('twitter_active_profile_username', activeProfile.username);

        alert(`Perfil "${username}" guardado.`);
        populateProfileSelector();
        displayProfile(activeProfile);
    };

    profileSelector.addEventListener('change', () => {
        const selectedUsername = profileSelector.value;
        const selectedProfile = profilesList.find(p => p.username === selectedUsername);
        if (selectedProfile) {
            activeProfile = selectedProfile;
            localStorage.setItem('twitter_active_profile_username', activeProfile.username);
            displayProfile(activeProfile);
        }
    });

    newProfileBtn.addEventListener('click', () => {
        displayProfile(null); // Llamar con null para limpiar el formulario
    });
    
    profilePicInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                tempProfilePicBase64 = e.target.result;
                profilePicPreview.src = tempProfilePicBase64;
            };
            reader.readAsDataURL(file);
        }
    });

    saveProfileBtn.addEventListener('click', saveProfile);
    
    // --- LÓGICA DE TWEETS (casi sin cambios) ---

    addImageBtn.addEventListener('click', () => tweetImageInput.click());
    tweetImageInput.addEventListener('change', (event) => {
        const file = event.target.files[0];
        if (file) {
            const reader = new FileReader();
            reader.onload = (e) => {
                tweetImageBase64 = e.target.result;
                imagePreview.src = tweetImageBase64;
                imagePreview.style.display = 'block';
            };
            reader.readAsDataURL(file);
        }
    });

    const renderTweets = () => {
        timeline.innerHTML = '';
        const sortedTweets = tweets.sort((a, b) => b.id - a.id); // Ordenar por ID (fecha)
        sortedTweets.forEach(tweet => {
            const tweetCard = document.createElement('div');
            tweetCard.classList.add('tweet-card');

            const author = tweet.profile || { username: 'Usuario Anónimo', picture: 'https://via.placeholder.com/100' };
            const tweetDate = new Date(tweet.id);
            const timestamp = `${tweetDate.toLocaleDateString('es-GT')} ${tweetDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}`;
            const imageHTML = tweet.image ? `<img src="${tweet.image}" alt="Imagen del tweet" class="tweet-image">` : '';

            tweetCard.innerHTML = `
                <img src="${author.picture}" alt="Foto de perfil" class="tweet-author-pic">
                <div class="tweet-body">
                    <div class="tweet-header">
                        <span class="tweet-author-name">${author.username}</span>
                        <span class="tweet-timestamp">${timestamp}</span>
                    </div>
                    <p class="tweet-text">${tweet.text}</p>
                    ${imageHTML}
                </div>
                <button class="delete-tweet-btn" data-id="${tweet.id}"><i class="fas fa-times"></i></button>
            `;
            timeline.appendChild(tweetCard); // Usar appendChild para orden cronológico
        });
    };

    const loadTweets = () => {
        const savedTweets = JSON.parse(localStorage.getItem('twitter_tweets'));
        if (savedTweets) {
            tweets = savedTweets;
            renderTweets();
        }
    };

    tweetForm.addEventListener('submit', (event) => {
        event.preventDefault();
        if (!activeProfile.username) {
            alert('Debes crear o seleccionar un perfil antes de twittear.');
            return;
        }
        const tweetText = tweetInput.value.trim();
        if (tweetText === '' && !tweetImageBase64) {
            alert('El tweet no puede estar vacío.');
            return;
        }

        const newTweet = {
            id: Date.now(),
            profile: { ...activeProfile },
            text: tweetText,
            image: tweetImageBase64
        };

        tweets.push(newTweet);
        localStorage.setItem('twitter_tweets', JSON.stringify(tweets));
        
        tweetForm.reset();
        imagePreview.style.display = 'none';
        tweetImageBase64 = null;
        renderTweets();
    });
    
    timeline.addEventListener('click', (event) => {
        const deleteButton = event.target.closest('.delete-tweet-btn');
        if (deleteButton) {
            const tweetId = Number(deleteButton.dataset.id);
            tweets = tweets.filter(tweet => tweet.id !== tweetId);
            localStorage.setItem('twitter_tweets', JSON.stringify(tweets));
            renderTweets();
        }
    });

    // --- INICIALIZACIÓN ---
    loadProfiles();
    loadTweets();
});