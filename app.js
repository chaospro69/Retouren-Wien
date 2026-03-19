// 1. LOGIN-SCHUTZ (Ändere dein Passwort hier!)
const MEIN_PASSWORT = "chaos69"; 

function loginPrüfen() {
    // Diese Abfrage erscheint nur in der Lagerverwaltung (index.html)
    const eingabe = prompt("Bitte Passwort für die Lagerverwaltung eingeben:");
    if (eingabe !== MEIN_PASSWORT) {
        alert("Falsches Passwort! Zugriff verweigert.");
        document.body.innerHTML = "<h1 style='text-align:center; margin-top:50px; color:red;'>⚠️ Zugriff verweigert</h1><p style='text-align:center;'>Bitte Seite neu laden und korrektes Passwort eingeben.</p>";
        return false;
    }
    return true;
}

// Nur in der index.html (Lagerverwaltung) nach dem Passwort fragen
if (window.location.pathname.includes("index.html") || window.location.pathname.endsWith("/")) {
    if (!loginPrüfen()) {
        throw new Error("Login abgebrochen"); // Stoppt den restlichen Code
    }
}

// 2. DEINE FIREBASE-KONFIGURATION
const firebaseConfig = {
    apiKey: "AIzaSyDo8vuxTCairpbb-5hb5gfapnyfGtxw2fI",
    authDomain: "retouren-test.firebaseapp.com",
    projectId: "retouren-test",
    storageBucket: "retouren-test.firebasestorage.app",
    messagingSenderId: "892831768222",
    appId: "1:892831768222:web:12b48d305c7889c13e258f"
};

// 3. FIREBASE STARTEN
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// 4. FUNKTION: ARTIKEL IN DER CLOUD SPEICHERN
async function speichern() {
    const name = document.getElementById('art_name').value;
    const preis = document.getElementById('art_preis').value;
    const menge = document.getElementById('art_menge').value;
    const kat = document.getElementById('art_kat').value;
    const zustand = document.getElementById('art_zustand').value;
    const info = document.getElementById('art_info').value;
    const fotoInput = document.getElementById('art_foto');

    if (!name || !preis || fotoInput.files.length === 0) {
        alert("Bitte Name, Preis und Foto angeben!");
        return;
    }

    const btn = document.getElementById('btn-save');
    btn.innerText = "Wird hochgeladen...";
    btn.disabled = true;

    try {
        const bildData = await komprimieren(fotoInput.files[0]);

        await db.collection("lager").add({
            name: name,
            preis: preis,
            menge: menge || 1,
            kat: kat,
            zustand: zustand,
            info: info,
            bild: bildData,
            erstelltAm: firebase.firestore.FieldValue.serverTimestamp()
        });

        alert("Erfolgreich in der Cloud gespeichert!");
        document.getElementById('art_name').value = "";
        document.getElementById('art_preis').value = "";
        document.getElementById('art_info').value = "";
        fotoInput.value = "";
        btn.innerText = "IN DIE CLOUD SPEICHERN";
        btn.disabled = false;
        
    } catch (error) {
        console.error("Fehler beim Speichern:", error);
        alert("Fehler! Bitte prüfe die Konsole (F12).");
        btn.disabled = false;
        btn.innerText = "IN DIE CLOUD SPEICHERN";
    }
}

// 5. FUNKTION: BILD VERKLEINERN
function komprimieren(file) {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = (e) => {
            const img = new Image();
            img.src = e.target.result;
            img.onload = () => {
                const canvas = document.createElement('canvas');
                const MAX_WIDTH = 600;
                const scale = MAX_WIDTH / img.width;
                canvas.width = MAX_WIDTH;
                canvas.height = img.height * scale;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL('image/jpeg', 0.6));
            };
        };
    });
}

// 6. FUNKTION: DATEN ANZEIGEN
function anzeigen() {
    const div = document.getElementById('lagerListe');
    if(!div) return;

    db.collection("lager").orderBy("erstelltAm", "desc").onSnapshot((snapshot) => {
        div.innerHTML = "";
        snapshot.forEach((doc) => {
            const a = doc.data();
            div.innerHTML += `
                <div class="artikel-item" style="background:white; padding:10px; border-radius:8px; margin-top:10px; border-left:5px solid #007bff; display:flex; gap:15px; align-items:center; box-shadow: 0 2px 5px rgba(0,0,0,0.05);">
                    <img src="${a.bild}" style="width:80px; height:80px; object-fit:cover; border-radius:4px; flex-shrink:0;">
                    <div style="flex-grow:1; font-size:0.9rem;">
                        <strong>${a.zustand} | ${a.name}</strong><br>
                        <span style="color:#28a745; font-weight:bold;">${a.preis} €</span> | Menge: ${a.menge || 1}<br>
                        <button onclick="loeschenCloud('${doc.id}')" style="background:#dc3545; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; margin-top:5px; font-size:0.75rem;">Löschen</button>
                    </div>
                </div>
            `;
        });
    });
}

// 7. FUNKTION: LÖSCHEN
async function loeschenCloud(id) {
    if(confirm("Dauerhaft aus der Cloud löschen?")) {
        await db.collection("lager").doc(id).delete();
    }
}