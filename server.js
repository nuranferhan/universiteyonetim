const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// Routes
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const ogrenciRoutes = require('./routes/ogrenci');
const ogretmenRoutes = require('./routes/ogretmen');

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/ogrenci', ogrenciRoutes);
app.use('/api/ogretmen', ogretmenRoutes);

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

app.listen(PORT, () => {
  console.log(`Server ${PORT} portunda çalışıyor...`);
  console.log(`http://localhost:${PORT}`);
});