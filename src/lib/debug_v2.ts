
import { initializeApp } from 'firebase/app';
import { getFirestore, collection, getDocs, query, where } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

async function checkV2() {
    console.log("--- INSPECCIÓN DE MATRIZ V2 ---");
    const q = query(collection(db, 'IdealTimesV2'));
    const snap = await getDocs(q);
    
    snap.forEach(doc => {
        const data = doc.data();
        console.log(`ID: ${doc.id}`);
        console.log(`  Equipo: ${data.equipmentType}`);
        console.log(`  Potencia: ${data.power}`);
        console.log(`  RPM: ${data.rpm}`);
        console.log(`  Tarea ID: ${data.taskId}`);
        console.log(`  Tiempo: ${data.time}h`);
        console.log("----------------------------");
    });
}

checkV2();
