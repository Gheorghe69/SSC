const toggleLink = document.getElementById('toggle-link');
const btnAction = document.getElementById('btn-action');
const emailInput = document.getElementById('email');
const authForm = document.getElementById('auth-form');

let isLogin = false;

// 1. Schimbarea între Login și Register
toggleLink.addEventListener('click', () => {
    isLogin = !isLogin;
    btnAction.innerText = isLogin ? "Conectare" : "Creează cont nou";
    emailInput.style.display = isLogin ? "none" : "block";
    toggleLink.innerText = isLogin ? "Creează cont nou" : "Loghează-te";
    
    // Opțional: Resetăm câmpurile când schimbăm modul
    authForm.reset();
});

// 2. Trimiterea datelor către Server
authForm.addEventListener('submit', async (e) => {
    e.preventDefault(); // Oprește reîncărcarea paginii (comportamentul default al formularelor)

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const email = isLogin ? null : emailInput.value;

    // Pregătim obiectul cu date
    const userData = {
        username: username,
        password: password,
        email: email
    };

    try {
        // Trimitem datele către serverul nostru
        const response = await fetch('http://localhost:3000/api/register', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(userData)
        });

        const result = await response.json();

        if (response.ok) {
            alert("Succes: " + result.message);
            authForm.reset(); // Curățăm formularul după succes
        } else {
            alert("Eroare: " + result.error);
        }
    } catch (error) {
        console.error("Eroare la conexiune:", error);
        alert("Serverul nu răspunde. Asigură-te că ai pornit 'node server.js' în terminal!");
    }
});