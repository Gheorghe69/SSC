const toggleLink = document.getElementById('toggle-link');
const btnAction = document.getElementById('btn-action');
const emailInput = document.getElementById('email');
const authForm = document.getElementById('auth-form');

let isLogin = false;

toggleLink.addEventListener('click', () => {
    isLogin = !isLogin;
    btnAction.innerText = isLogin ? "Conectare" : "Creează cont nou";
    emailInput.style.display = isLogin ? "none" : "block";
    toggleLink.innerText = isLogin ? "Creează cont nou" : "Loghează-te";
    authForm.reset();
});

authForm.addEventListener('submit', async (e) => {
    e.preventDefault(); 

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    const email = isLogin ? null : emailInput.value;

    const userData = { username, password, email };

    // Stabilim adresa în funcție de ce vrea utilizatorul: Login sau Register
    const endpoint = isLogin ? '/api/login' : '/api/register';

    try {
        const response = await fetch(`http://localhost:3000${endpoint}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(userData)
        });

        const result = await response.json();

        if (response.ok) {
            alert("Succes: " + result.message);
            
            // SALVĂM ID-ul în memoria browserului (fără asta, dashboard-ul va fi gol)
            if (result.userId) {
                localStorage.setItem('userId', result.userId);
                window.location.href = 'dashboard.html';
            } else if (!isLogin) {
                // Dacă tocmai s-a înregistrat, îl trecem pe modul login automat
                toggleLink.click();
            }
        } else {
            alert("Eroare: " + result.error);
        }
    } catch (error) {
        console.error("Eroare la conexiune:", error);
        alert("Serverul nu răspunde!");
    }
});