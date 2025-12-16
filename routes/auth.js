const express = require('express');
const router2 = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { sql, poolPromise } = require('../config/database');

// Admin Giriş
router2.post('/admin/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    
    if (username === 'admin' && password === 'admin123') {
      const token = jwt.sign(
        { id: 1, type: 'admin', username: 'admin' },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );
      
      return res.json({
        success: true,
        token,
        user: { id: 1, username: 'admin', type: 'admin', name: 'Admin' }
      });
    }
    
    res.status(401).json({ success: false, message: 'Kullanıcı adı veya şifre hatalı!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğrenci Giriş
router2.post('/ogrenci/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const pool = await poolPromise;
    
    const result = await pool.request()
      .input('username', sql.VarChar, username)
      .query(`
        SELECT ogrenci_id, ogrenci_no, ad, soyad, email, sifre, bolum_id
        FROM Ogrenci 
        WHERE (ogrenci_no = @username OR email = @username)
      `);
    
    if (result.recordset.length === 0) {
      return res.status(401).json({ success: false, message: 'Öğrenci bulunamadı!' });
    }
    
    const ogrenci = result.recordset[0];
    
    // Şifre kontrolü
    const isValidPassword = await bcrypt.compare(password, ogrenci.sifre);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Şifre hatalı!' });
    }
    
    const token = jwt.sign(
      { id: ogrenci.ogrenci_id, type: 'ogrenci' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        type: 'ogrenci',
        ogrenci_id: ogrenci.ogrenci_id,
        ogrenci_no: ogrenci.ogrenci_no,
        ad: ogrenci.ad,
        soyad: ogrenci.soyad,
        email: ogrenci.email
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Öğretmen Giriş
router2.post('/ogretmen/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const pool = await poolPromise;
    
    const result = await pool.request()
      .input('email', sql.VarChar, email)
      .query(`
        SELECT ogretmen_id, ad, soyad, email, unvan, sifre, bolum_id
        FROM OgretimGorevlisi 
        WHERE email = @email
      `);
    
    if (result.recordset.length === 0) {
      return res.status(401).json({ success: false, message: 'Öğretmen bulunamadı!' });
    }
    
    const ogretmen = result.recordset[0];
    
    // Şifre kontrolü
    const isValidPassword = await bcrypt.compare(password, ogretmen.sifre);
    if (!isValidPassword) {
      return res.status(401).json({ success: false, message: 'Şifre hatalı!' });
    }
    
    const token = jwt.sign(
      { id: ogretmen.ogretmen_id, type: 'ogretmen' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    
    res.json({
      success: true,
      token,
      user: {
        type: 'ogretmen',
        ogretmen_id: ogretmen.ogretmen_id,
        ad: ogretmen.ad,
        soyad: ogretmen.soyad,
        email: ogretmen.email,
        unvan: ogretmen.unvan
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router2;