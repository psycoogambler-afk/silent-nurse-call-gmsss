const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(express.static(path.join(__dirname, 'public')));

let nurses = [
  { id: 'NUR-101', name: 'Pema Sherpa', ward: 'General Ward A', shift: 'Morning', phone: '9832001122', role: 'Senior Nurse' },
  { id: 'NUR-102', name: 'Anita Tamang', ward: 'ICU', shift: 'Evening', phone: '9832003344', role: 'Staff Nurse' }
];

let patients = [
  {
    id: 'PAT-101',
    bedNo: 'Bed 101',
    ward: 'General Ward A',
    name: 'Ramesh Subba',
    age: 58,
    gender: 'Male',
    condition: 'Stroke Recovery (Non-Verbal)',
    nurseId: 'NUR-101',
    nurseName: 'Pema Sherpa',
    admittedAt: new Date(Date.now() - 86400000 * 2).toISOString()
  },
  {
    id: 'PAT-102',
    bedNo: 'Bed 102',
    ward: 'General Ward A',
    name: 'Maya Rai',
    age: 64,
    gender: 'Female',
    condition: 'Paralysis (Lower Limb)',
    nurseId: 'NUR-101',
    nurseName: 'Pema Sherpa',
    admittedAt: new Date(Date.now() - 86400000 * 1).toISOString()
  },
  {
    id: 'PAT-103',
    bedNo: 'Bed 103',
    ward: 'ICU',
    name: 'Tashi Bhutia',
    age: 49,
    gender: 'Male',
    condition: 'Post-Op Non-Verbal Care',
    nurseId: 'NUR-102',
    nurseName: 'Anita Tamang',
    admittedAt: new Date().toISOString()
  }
];

let alerts = [];
let auditLogs = [
  {
    id: 'LOG-INIT',
    time: new Date().toISOString(),
    event: 'SYSTEM_START',
    detail: 'Silent Nurse Call System (System Cam + ESP32-CAM) started — GMSSS Chota Samdong, Soreng, Sikkim'
  }
];

app.get('/health', (req, res) => {
  res.json({ status: 'ok', school: 'GMSSS Chota Samdong, Soreng, Sikkim' });
});

app.get('/api/nurses', (req, res) => res.json(nurses));
app.post('/api/nurses', (req, res) => {
  const { name, ward, shift, phone, role } = req.body;
  if (!name) return res.status(400).json({ error: 'Nurse name is required' });
  const item = {
    id: 'NUR-' + Math.floor(100 + Math.random() * 900),
    name, ward: ward || 'General Ward A', shift: shift || 'Morning', phone: phone || '', role: role || 'Staff Nurse'
  };
  nurses.unshift(item);
  auditLogs.unshift({ id: 'LOG-' + Date.now(), time: new Date().toISOString(), event: 'NURSE_REGISTERED', detail: `${item.name} (${item.ward})` });
  res.status(201).json(item);
});
app.delete('/api/nurses/:id', (req, res) => {
  nurses = nurses.filter(n => n.id !== req.params.id);
  res.json({ deleted: true });
});

app.get('/api/patients', (req, res) => res.json(patients));
app.post('/api/patients', (req, res) => {
  const { bedNo, ward, name, age, gender, condition, nurseId } = req.body;
  if (!name || !bedNo) return res.status(400).json({ error: 'Patient name and Bed No. are required' });
  const nurse = nurses.find(n => n.id === nurseId);
  const item = {
    id: 'PAT-' + Math.floor(100 + Math.random() * 900),
    bedNo, ward: ward || 'General Ward A', name, age: age || '', gender: gender || 'Other',
    condition: condition || 'Non-Verbal Care',
    nurseId: nurse ? nurse.id : '',
    nurseName: nurse ? nurse.name : 'Unassigned',
    admittedAt: new Date().toISOString()
  };
  patients = patients.filter(p => p.bedNo.toLowerCase() !== bedNo.toLowerCase());
  patients.unshift(item);
  auditLogs.unshift({ id: 'LOG-' + Date.now(), time: new Date().toISOString(), event: 'PATIENT_REGISTERED', detail: `${item.name} -> ${item.bedNo}` });
  res.status(201).json(item);
});
app.delete('/api/patients/:id', (req, res) => {
  patients = patients.filter(p => p.id !== req.params.id);
  res.json({ deleted: true });
});

app.get('/api/alerts', (req, res) => res.json(alerts));
app.post('/api/alerts', (req, res) => {
  const { bedNo, room, patient, type, priority, source, confidence } = req.body;
  const matched = patients.find(p => bedNo && p.bedNo.toLowerCase() === bedNo.toLowerCase()) || patients[0];
  const item = {
    id: 'REQ-' + Math.floor(1000 + Math.random() * 9000),
    bedNo: bedNo || (matched ? matched.bedNo : 'Bed 101'),
    room: room || (matched ? `${matched.bedNo} - ${matched.ward}` : 'Bed 101 - General Ward A'),
    patient: patient || (matched ? matched.name : 'Non-Verbal Patient'),
    nurse: matched ? matched.nurseName : 'Unassigned',
    type: type || 'Need Help',
    priority: priority || 'NORMAL',
    source: source || 'Webcam AI',
    confidence: confidence || 'N/A',
    status: 'PENDING',
    timestamp: new Date().toISOString()
  };
  alerts.unshift(item);
  auditLogs.unshift({ id: 'LOG-' + Date.now(), time: new Date().toISOString(), event: 'CALL_TRIGGERED', detail: `${item.priority} | ${item.room} | ${item.type} (${item.source})` });
  res.status(201).json(item);
});
app.patch('/api/alerts/:id', (req, res) => {
  const a = alerts.find(x => x.id === req.params.id);
  if (!a) return res.status(404).json({ error: 'Alert not found' });
  if (req.body.status) a.status = req.body.status;
  auditLogs.unshift({ id: 'LOG-' + Date.now(), time: new Date().toISOString(), event: `STATUS_${a.status}`, detail: `${a.id} -> ${a.status}` });
  res.json(a);
});

app.get('/api/logs', (req, res) => res.json(auditLogs.slice(0, 200)));

app.get('*', (req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

console.log(`[startup] Starting Silent Nurse Call System (PORT=${PORT}, NODE=${process.version})`);
app.listen(PORT, '0.0.0.0', () => console.log(`Silent Nurse Call System running on 0.0.0.0:${PORT}`));
