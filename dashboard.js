const userId = localStorage.getItem('userId');

if (!userId) {
    window.location.href = 'SaveVault.html';
}

// Generare culori pentru iconițe
function getAvatarColor(name) {
    const colors = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#64748b'];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
}

// Încărcare parole
async function loadPasswords() {
    try {
        const response = await fetch(`http://localhost:3000/api/get-passwords/${userId}`);
        const passwords = await response.json();
        
        const grid = document.getElementById('passwords-grid');
        grid.innerHTML = ''; 

        if (passwords.length === 0) {
            grid.innerHTML = '<p style="color:gray; text-align:center;">Nu ai nicio parolă salvată.</p>';
            return;
        }

        passwords.forEach(p => {
            const row = document.createElement('div');
            row.style.display = 'grid';
            row.style.gridTemplateColumns = '1.5fr 1.5fr 1.2fr';
            row.style.alignItems = 'center';
            row.style.padding = '16px 0';
            row.style.borderBottom = '1px solid #e2e8f0';

            row.innerHTML = `
                <div style="display: flex; align-items: center; gap: 12px;">
                    <div style="width: 36px; height: 36px; border-radius: 50%; background: ${getAvatarColor(p.site_name)}; color: white; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 14px;">
                        ${p.site_name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <div style="font-weight: 600; font-size: 14px;">${p.site_name}</div>
                        <div style="font-size: 12px; color: #94a3b8;">${p.site_url || ''}</div>
                    </div>
                </div>
                
                <div style="font-size: 14px; color: #64748b;">${p.site_username}</div>
                
                <div style="display: flex; justify-content: flex-end; gap: 18px; color: #94a3b8;">
                    <i class="far fa-eye" style="cursor: pointer;" title="Vezi parola" onclick="alert('Parola este: ${p.site_password}')"></i>
                    <i class="far fa-copy" style="cursor: pointer;" onclick="copyToClipboard('${p.site_password}')" title="Copiază"></i>
                    <i class="far fa-edit" style="cursor: pointer;" onclick="editPassword(${p.id}, '${p.site_name}', '${p.site_password}')" title="Editează"></i>
                    <i class="far fa-trash-alt" style="cursor: pointer; color: #ef4444;" onclick="deletePassword(${p.id})" title="Șterge"></i>
                </div>
            `;
            grid.appendChild(row);
        });
    } catch (error) {
        console.error("Eroare la încărcare:", error);
    }
}

// Salvare parolă nouă
async function savePassword() {
    const siteName = document.getElementById('siteName').value;
    const siteUrl = document.getElementById('siteUrl').value;
    const siteUser = document.getElementById('siteUser').value;
    const sitePass = document.getElementById('sitePass').value;

    if (!siteName || !siteUser || !sitePass) {
        alert("Te rugăm să completezi câmpurile!");
        return;
    }

    const data = { userId, siteName, siteUrl, siteUser, sitePass };

    try {
        const response = await fetch('http://localhost:3000/api/save-password', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });

        if (response.ok) {
            document.getElementById('addModal').style.display = 'none';
            // Reset form
            document.getElementById('siteName').value = '';
            document.getElementById('siteUrl').value = '';
            document.getElementById('siteUser').value = '';
            document.getElementById('sitePass').value = '';
            loadPasswords();
        }
    } catch (error) {
        console.error("Eroare la salvare:", error);
    }
}

// Copiere
function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => alert("Copiat!"));
}

// Ștergere
async function deletePassword(id) {
    if (!confirm("Sigur ștergi?")) return;
    await fetch(`http://localhost:3000/api/delete-password/${id}`, { method: 'DELETE' });
    loadPasswords();
}

// Editare
async function editPassword(id, name, oldPass) {
    const newPass = prompt(`Introdu noua parolă pentru ${name}:`, oldPass);
    if (newPass && newPass !== oldPass) {
        await fetch(`http://localhost:3000/api/update-password/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ newPass })
        });
        loadPasswords();
    }
}

window.onload = loadPasswords;