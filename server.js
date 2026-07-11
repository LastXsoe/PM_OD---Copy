const express = require('express');
const cors = require('cors');
const { google } = require('googleapis');
const multer = require('multer');
const path = require('path');
const sharp = require('sharp');
const { createClient } = require('@supabase/supabase-js');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// 1. ดึงค่าจาก Environment Variables ของ Render.com
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

// 2. ตั้งค่าการเชื่อมต่อ Supabase และ Google Sheets
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

// Render จะใช้ไฟล์จาก GOOGLE_APPLICATION_CREDENTIALS อัตโนมัติ
const auth = new google.auth.GoogleAuth({
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
});

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

// 3. ฟังก์ชันเซฟรูปลง Supabase (พร้อมบีบอัด และแยกโฟลเดอร์ตาม ตำแหน่ง/วันที่)
async function saveToSupabase(files, fieldName, location, pmDate) {
    if (!files || files.length === 0) return "-";
    const matchedFiles = files.filter(f => f.fieldname === fieldName);
    if (matchedFiles.length === 0) return "-";

    let uploadedUrls = [];
    
    // ทำความสะอาดชื่อ
    const safeLocation = location ? String(location).replace(/[\/\\?%*:|"<>]/g, '_').trim() : 'ไม่ระบุตำแหน่ง';
    const safeDate = pmDate ? String(pmDate).replace(/\//g, '-').trim() : 'ไม่ระบุวันที่';

    for (const file of matchedFiles) {
        const filename = Date.now() + '-' + Math.round(Math.random() * 1E9) + '.jpg';
        const supabasePath = `${safeLocation}/${safeDate}/${filename}`; // จัดโฟลเดอร์ใน Supabase
        
        let fileBuffer = file.buffer;

        if (file.mimetype.startsWith('image/')) {
            try {
                fileBuffer = await sharp(file.buffer)
                    .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true })
                    .jpeg({ quality: 60, progressive: true }) 
                    .toBuffer();
            } catch (sharpError) {
                console.error("⚠️ ล้มเหลวในการบีบอัดรูปภาพ:", sharpError);
            }
        }

        // อัปโหลดขึ้น Supabase Bucket ชื่อ 'pm-images'
        const { data, error } = await supabase.storage
            .from('pm-images')
            .upload(supabasePath, fileBuffer, { contentType: 'image/jpeg' });

        if (error) {
            console.error("🔥 Error Uploading to Supabase:", error);
            continue;
        }

        // ดึง URL แบบ Public
        const { data: publicUrlData } = supabase.storage.from('pm-images').getPublicUrl(supabasePath);
        uploadedUrls.push(publicUrlData.publicUrl);
    }
    return uploadedUrls.length > 0 ? uploadedUrls.join(",") : "-";
}

// ================= API สำหรับจัดการข้อมูลสถานี =================
app.get('/api/stations', async (req, res) => {
    try {
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });
        const response = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'station_assets!A:F' });
        const rows = response.data.values || [];
        const stations = rows.slice(1).map((row, index) => ({
            rowIndex: index + 2, 
            stationId: row[0] ? parseInt(row[0].trim(), 10) : 99999, 
            location: row[1] ? String(row[1]).trim() : '',
            serialNo: row[2] ? String(row[2]).trim() : '', 
            expressway: row[3] ? String(row[3]).trim() : '',
            department: row[4] ? String(row[4]).trim() : '-',
            tor: row[5] ? String(row[5]).trim() : '-'
        })).filter(st => st.location !== '' || st.serialNo !== '');
        res.json(stations);
    } catch (error) { res.status(500).send('ดึงข้อมูลสถานีล้มเหลว'); }
});

app.post('/api/stations', async (req, res) => {
    const { location, serialNo, expressway, department, tor } = req.body;
    try {
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });
        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID, range: 'station_assets!B:F', valueInputOption: 'USER_ENTERED',
            requestBody: { values: [[location, serialNo, expressway, department, tor || '-']] },
        });
        res.status(200).send('เพิ่มข้อมูลสำเร็จ');
    } catch (error) { res.status(500).send('เกิดข้อผิดพลาด'); }
});

app.put('/api/stations/:rowIndex', async (req, res) => {
    const { rowIndex } = req.params; 
    const { location, serialNo, expressway, department, tor } = req.body;
    try {
        const client = await auth.getClient(); 
        const sheets = google.sheets({ version: 'v4', auth: client });
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID, range: `station_assets!B${rowIndex}:F${rowIndex}`, valueInputOption: 'USER_ENTERED',
            requestBody: { values: [[location, serialNo, expressway, department, tor || '-']] },
        });
        res.status(200).send('อัปเดตข้อมูลสำเร็จ');
    } catch (error) { res.status(500).send('เกิดข้อผิดพลาด'); }
});

app.delete('/api/stations/:rowIndex', async (req, res) => {
    const { rowIndex } = req.params;
    try {
        const client = await auth.getClient(); 
        const sheets = google.sheets({ version: 'v4', auth: client });
        await sheets.spreadsheets.values.clear({ spreadsheetId: SPREADSHEET_ID, range: `station_assets!A${rowIndex}:F${rowIndex}` });
        res.status(200).send('ลบข้อมูลสำเร็จ');
    } catch (error) { res.status(500).send('เกิดข้อผิดพลาด'); }
});

// ================= API สำหรับใบงาน PM =================
app.get('/api/reports-list', async (req, res) => {
    try {
        const client = await auth.getClient(); 
        const sheets = google.sheets({ version: 'v4', auth: client });
        const response = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Sheet1!A2:AC' });
        const rows = response.data.values || [];
        
        let locCount = {};
        const reports = rows.map((row, index) => {
            const loc = row[2] || '';
            let round = 1;
            if(loc && loc !== '-') {
                locCount[loc] = (locCount[loc] || 0) + 1;
                round = locCount[loc];
            }
            return {
                rowNumber: index + 2, reportId: row[0] || '', pmDate: row[1] || '', location: loc, serialNo: row[3] || '',
                tor: row[28] || '-', pmRound: round
            };
        }).filter(r => r.reportId !== '');
        res.json(reports);
    } catch (error) { res.status(500).send('ดึงรายการล้มเหลว'); }
});

app.get('/api/get-pm-by-row', async (req, res) => {
    const { rowNumber } = req.query;
    try {
        const client = await auth.getClient(); 
        const sheets = google.sheets({ version: 'v4', auth: client });
        const response = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `Sheet1!A${rowNumber}:AC${rowNumber}` });
        const rows = response.data.values || [];
        if (rows.length > 0) res.json({ found: true, data: rows[0] }); else res.json({ found: false });
    } catch (error) { res.status(500).json({ error: error.message }); }
});

app.post('/api/submit-pm', upload.any(), async (req, res) => {
    try {
        const client = await auth.getClient();
        const { pmDate, location, expressway, serialNo, department, additionalComment, tor } = req.body;
        const checklistData = JSON.parse(req.body.checklistData);

        // เซฟรูปลง Supabase
        const setupId = await saveToSupabase(req.files, 'img_setup', location, pmDate);
        const deviceId = await saveToSupabase(req.files, 'img_device', location, pmDate);
        const processId = await saveToSupabase(req.files, 'img_process', location, pmDate);
        const otherId = await saveToSupabase(req.files, 'img_other', location, pmDate);

        const rowData = [
            `PM-${serialNo}-${pmDate.replace(/\//g, '')}`, pmDate, location, serialNo, expressway, department,
            checklistData.status_1, checklistData.status_2, checklistData.status_3, checklistData.status_4,
            checklistData.status_5, checklistData.status_6, checklistData.status_7, checklistData.volt_7,
            checklistData.status_8, checklistData.volt_8_in, checklistData.volt_8_out, checklistData.status_9,
            checklistData.status_10, checklistData.volt_10, checklistData.status_11, checklistData.status_12, checklistData.status_13,
            setupId, deviceId, processId, otherId, additionalComment || "-",
            tor || "-"
        ];

        const sheets = google.sheets({ version: 'v4', auth: client });
        await sheets.spreadsheets.values.append({
            spreadsheetId: SPREADSHEET_ID, range: 'Sheet1!A:AC', valueInputOption: 'USER_ENTERED',
            requestBody: { values: [rowData] },
        });
        res.status(200).send('บันทึกข้อมูลสำเร็จ');
    } catch (error) { res.status(500).send(error.message || 'บันทึกข้อมูลผิดพลาด'); }
});

app.post('/api/update-pm', upload.any(), async (req, res) => {
    try {
        const client = await auth.getClient();
        const { rowNumber, pmDate, location, expressway, serialNo, department, additionalComment,
                old_img_setup, old_img_device, old_img_process, old_img_other, tor } = req.body;
        const checklistData = JSON.parse(req.body.checklistData);
        
        const updateSupabaseFiles = async (fieldName, oldVal) => {
            const files = req.files ? req.files.filter(f => f.fieldname === fieldName) : [];
            if (files.length > 0) return await saveToSupabase(req.files, fieldName, location, pmDate);
            return oldVal || "-";
        };

        const setupId = await updateSupabaseFiles('img_setup', old_img_setup);
        const deviceId = await updateSupabaseFiles('img_device', old_img_device);
        const processId = await updateSupabaseFiles('img_process', old_img_process);
        const otherId = await updateSupabaseFiles('img_other', old_img_other);

        const rowData = [
            `PM-${serialNo}-${pmDate.replace(/\//g, '')}`, pmDate, location, serialNo, expressway, department,
            checklistData.status_1, checklistData.status_2, checklistData.status_3, checklistData.status_4,
            checklistData.status_5, checklistData.status_6, checklistData.status_7, checklistData.volt_7,
            checklistData.status_8, checklistData.volt_8_in, checklistData.volt_8_out, checklistData.status_9,
            checklistData.status_10, checklistData.volt_10, checklistData.status_11, checklistData.status_12, checklistData.status_13,
            setupId, deviceId, processId, otherId, additionalComment || "-",
            tor || "-"
        ];

        const sheets = google.sheets({ version: 'v4', auth: client });
        await sheets.spreadsheets.values.update({
            spreadsheetId: SPREADSHEET_ID, range: `Sheet1!A${rowNumber}:AC${rowNumber}`, valueInputOption: 'USER_ENTERED',
            requestBody: { values: [rowData] },
        });
        res.status(200).send('อัปเดตข้อมูลสำเร็จ');
    } catch (error) { res.status(500).send(error.message || 'อัปเดตข้อมูลผิดพลาด'); }
});

app.delete('/api/delete-pm/:rowNumber', async (req, res) => {
    try {
        const client = await auth.getClient(); 
        const sheets = google.sheets({ version: 'v4', auth: client });
        await sheets.spreadsheets.values.clear({ spreadsheetId: SPREADSHEET_ID, range: `Sheet1!A${req.params.rowNumber}:AC${req.params.rowNumber}` });
        res.status(200).send('ลบข้อมูลสำเร็จ');
    } catch (error) { res.status(500).send('ลบข้อมูลผิดพลาด'); }
});

// ================= API สำหรับหน้า Dashboard & Chart =================
app.get('/api/dashboard-stats', async (req, res) => {
    try {
        const filterRound = req.query.round; 
        const client = await auth.getClient();
        const sheets = google.sheets({ version: 'v4', auth: client });
        const response = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: 'Sheet1!A2:AC' });
        const rows = response.data.values || [];

        let locCount = {};
        let maxRound = 0;
        let globalStationPmCounts = {};

        const processedRows = rows.map(row => {
            const loc = row[2];
            if (loc && loc !== '-') {
                locCount[loc] = (locCount[loc] || 0) + 1;
                globalStationPmCounts[loc] = locCount[loc];
                if (locCount[loc] > maxRound) maxRound = locCount[loc];
                return { rowData: row, pmRound: locCount[loc], location: loc };
            }
            return { rowData: row, pmRound: 0, location: loc };
        });

        const targetRows = filterRound ? processedRows.filter(r => String(r.pmRound) === String(filterRound)) : processedRows;

        let totalPMs = targetRows.length;
        let uniqueStations = new Set();
        let totalDefects = 0;
        let totalChecks = 0;

        let defectBreakdown = {
            "กล้อง ALPR_สำรองข้อมูลการตั้งค่า": 0, "กล้อง ALPR_ทำความสะอาดกล้อง": 0, "กล้อง ALPR_จุดยึดกล้อง": 0, "กล้อง ALPR_ทดสอบการทำงาน": 0,
            "ตู้ Cabinet_ทำความสะอาดตู้": 0, "ตู้ Cabinet_จุดยึดตู้": 0, "เบรกเกอร์": 0, "Switching": 0, "Solar Charger": 0, "Battery": 0,
            "Router 4G": 0, "ระบบอื่นๆ_การเชื่อมต่ออินเทอร์เน็ต": 0, "ระบบอื่นๆ_สภาพสายไฟ/สายสัญญาณ": 0
        };

        const deviceMap = {
            6: "กล้อง ALPR_สำรองข้อมูลการตั้งค่า", 7: "กล้อง ALPR_ทำความสะอาดกล้อง", 8: "กล้อง ALPR_จุดยึดกล้อง", 9: "กล้อง ALPR_ทดสอบการทำงาน",
            10: "ตู้ Cabinet_ทำความสะอาดตู้", 11: "ตู้ Cabinet_จุดยึดตู้", 12: "เบรกเกอร์", 14: "Switching",
            17: "Solar Charger", 18: "Battery", 20: "Router 4G", 21: "ระบบอื่นๆ_การเชื่อมต่ออินเทอร์เน็ต", 22: "ระบบอื่นๆ_สภาพสายไฟ/สายสัญญาณ"
        };

        targetRows.forEach((item) => {
            const r = item.rowData;
            if (item.location && item.location !== '-') {
                uniqueStations.add(item.location);
            }
            Object.keys(deviceMap).forEach(idxStr => {
                const idx = parseInt(idxStr);
                if (r[idx] === "0") { totalDefects++; defectBreakdown[deviceMap[idx]]++; }
                if (r[idx] === "0" || r[idx] === "1") totalChecks++;
            });
        });

        const recentPMs = targetRows.slice(-5).reverse().map(item => ({
            pmDate: item.rowData[1] || '-', location: item.location || '-', serialNo: item.rowData[3] || '-', expressway: item.rowData[4] || '-', pmRound: item.pmRound
        }));

        res.json({
            totalPMs, uniqueStations: uniqueStations.size, totalDefects,
            defectRate: totalChecks > 0 ? ((totalDefects / totalChecks) * 100).toFixed(1) : 0,
            recentPMs, defectBreakdown, stationPmCounts: globalStationPmCounts, maxRound 
        });
    } catch (error) { res.status(500).send('ดึงข้อมูลแดชบอร์ดล้มเหลว'); }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));