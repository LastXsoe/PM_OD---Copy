// ================= DATA SCHEMA CONFIGURATION =================
const itemsForm = [
    { id: 1, device: "กล้อง ALPR", rowSpan: 4, task: "สำรองข้อมูลการตั้งค่า", desc: "ดำเนินการสำรองข้อมูลการตั้งค่า (Configuration) ทั้งหมดของกล้อง", note: "TOR 5.2.1", hasVolt: false },
    { id: 2, task: "ทำความสะอาดกล้อง", desc: "ทำความสะอาดตัวกล้องและเลนส์หน้ากล้องให้มีความสะอาด", note: "TOR 5.2.2", hasVolt: false },
    { id: 3, task: "จุดยึดกล้อง", desc: "ตรวจสอบสภาพความมั่นคงและบำรุงรักษาจุดยึดกล้องกับเสาไฟส่องสว่าง", note: "TOR 5.2.3", hasVolt: false },
    { id: 4, task: "ทดสอบการทำงาน", desc: "ทดสอบการทำงานของอุปกรณ์ให้ใช้งานได้ปกติ", note: "TOR 5.2.7", hasVolt: false },
    { id: 5, device: "ตู้ Cabinet", rowSpan: 2, task: "ทำความสะอาดตู้", desc: "ทำความสะอาดตู้เก็บอุปกรณ์กลางแจ้งทั้งภายนอกและภายในตู้", note: "TOR 5.2.3", hasVolt: false },
    { id: 6, task: "จุดยึดตู้", desc: "ตรวจสอบสภาพความมั่นคงของจุดยึดตู้เก็บอุปกรณ์กับเสาไฟส่องสว่าง", note: "TOR 5.2.3", hasVolt: false },
    { id: 7, device: "เบรกเกอร์", rowSpan: 1, task: "ตรวจวัดแรงดัน/ทดสอบทริป", desc: "วัดแรงดันไฟฟ้า <span class='volt-val'>{v}</span> V<br>เช็คขั้วต่อสาย, ทดสอบทริป/เปิด-ปิด", note: "TOR 5.2.5", hasVolt: true, type: 'single' },
    { id: 8, device: "Switching", rowSpan: 1, task: "ตรวจวัดแรงดันเข้า-ออก", desc: "ตรวจสอบแรงดันไฟฟ้าขาเข้า (Input) <span class='volt-val'>{vIn}</span> V<br>ตรวจสอบแรงดันไฟฟ้าขาออก (Output) <span class='volt-val'>{vOut}</span> V", note: "TOR 5.2.5", hasVolt: true, type: 'dual' },
    { id: 9, device: "Solar Charger", rowSpan: 1, task: "ตรวจสอบสถานะการทำงาน", desc: "ตรวจสอบหน้าจอ LED และความแน่นหนาของขั้วต่อสายไฟ", note: "TOR 5.2.5", hasVolt: false },
    { id: 10, device: "Battery", rowSpan: 1, task: "ตรวจสอบสภาพและแรงดัน", desc: "วัดแรงดันไฟฟ้า <span class='volt-val'>{v}</span> V<br>ตรวจสอบสภาพทางกายภาพ และทดสอบสำรองไฟ", note: "TOR 5.2.5", hasVolt: true, type: 'single' },
    { id: 11, device: "Router 4G", rowSpan: 1, task: "ตรวจสอบสถานะเครือข่าย", desc: "ตรวจสอบไฟสถานะ ความร้อน เสาสัญญาณ และเชื่อมต่อเครือข่าย", note: "TOR 5.2.5", hasVolt: false },
    { id: 12, device: "ระบบอื่นๆ", rowSpan: 2, task: "การเชื่อมต่ออินเทอร์เน็ต", desc: "รับประกันสัญญาณอินเทอร์เน็ตให้เชื่อมต่อได้อย่างต่อเนื่อง", note: "TOR 5.2.4", hasVolt: false },
    { id: 13, task: "สภาพสายไฟ/สายสัญญาณ", desc: "ตรวจสอบบำรุงรักษาสายไฟฟ้าและสายสัญญาณทั้งระบบ", note: "TOR 5.3.1", hasVolt: false }
];

// ตั้งค่าสีเริ่มต้นให้ Chart.js รองรับ Dark Mode
Chart.defaults.color = '#94a3b8';
Chart.defaults.borderColor = '#2d3748';

// Global State Variables
let editingRowIndex = null;
let globalStationsData = [];
let allReportsData = []; 
let currentFilteredReports = [];
let sortConfig = { key: 'stationId', asc: true }; 
let defectChartInstance = null;
window.currentUniqueStations = 0; 
window.globalStationPmCounts = {}; 

let currentDashboardRoundFilter = ''; 
let pmCalendar = null;

// ================= Theme Management System =================
window.changeTheme = function(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
    
    // ปรับสีกราฟ Chart.js ตามธีม
    let chartColor = '#94a3b8'; 
    let gridColor = '#2d3748';
    
    if(theme === 'light') { chartColor = '#6c757d'; gridColor = '#e9ecef'; }
    if(theme === 'eyecare') { chartColor = '#8c7e63'; gridColor = '#d6c8a8'; }
    
    Chart.defaults.color = chartColor;
    Chart.defaults.borderColor = gridColor;
    
    if(defectChartInstance) {
        defectChartInstance.options.scales.x.ticks.color = chartColor;
        defectChartInstance.options.scales.y.ticks.color = chartColor;
        defectChartInstance.options.scales.x.grid.color = gridColor;
        defectChartInstance.options.scales.y.grid.color = gridColor;
        defectChartInstance.update();
    }
};

// ================= Tab Management System =================
function switchTab(tab) {
    localStorage.setItem('activeTab', tab); 
    if(tab !== 'report') { document.title = 'ระบบจัดการ PM โครงการ OD MA'; }
    
    document.querySelectorAll('.content-section, .nav-links li').forEach(el => el.classList.remove('active'));
    document.getElementById('section_' + tab).classList.add('active');
    document.getElementById('tab_' + tab).classList.add('active');
    
    if(tab === 'pm') loadSavedReportsForEdit(); 
    if(tab === 'dashboard') {
        loadDashboardStats();
        setTimeout(() => { 
            if(pmCalendar) pmCalendar.updateSize(); 
            else renderCalendar();
        }, 250); 
    }
    if(tab === 'project') fetchStationsForTable(); 
}

function viewReportAsPDF(rowNumber) {
    document.getElementById('select_report').value = rowNumber; 
    fetchReportData();      
}

// ฟังก์ชันสำหรับเปิดแท็บ PM และดึงข้อมูลมาเพื่อแก้ไข
async function editReportFromList(rowNumber) {
    switchTab('pm');
    document.getElementById('pm_mode_select').value = 'edit';
    isEditMode = true;
    
    document.getElementById('pm_edit_select').style.display = 'block';
    document.getElementById('btnSubmit').style.display = 'none'; 
    document.getElementById('btnUpdate').style.display = 'block'; 
    document.getElementById('btnDelete').style.display = 'block';
    
    await loadSavedReportsForEdit(); 
    
    document.getElementById('pm_edit_select').value = rowNumber;
    await loadPmForEdit();
}

// ฟังก์ชันสำหรับลบใบงานตรงๆ จากหน้ารายงาน
async function deleteReportFromList(rowNumber) {
    if(confirm('⚠️ ลบแล้วไม่สามารถกู้คืนได้ ยืนยันการลบประวัตินี้หรือไม่?')) {
        try {
            const res = await fetch(`/api/delete-pm/${rowNumber}`, { method: 'DELETE' });
            if(res.ok) { 
                alert('ลบประวัติสำเร็จ!'); 
                await loadSavedReports(); 
                loadDashboardStats();
                
                if(document.getElementById('select_report').value == rowNumber) {
                    document.getElementById('bulk_print_container').innerHTML = '';
                    document.getElementById('report_checklist').innerHTML = '';
                    document.getElementById('page1').style.display = 'none';
                    document.getElementById('page2').style.display = 'none';
                    document.getElementById('page3').style.display = 'none';
                    document.getElementById('empty_pdf_state').style.display = 'block';
                }
            } else {
                alert('เกิดข้อผิดพลาดในการลบจากเซิร์ฟเวอร์');
            }
        } catch(e) { 
            alert('ลบข้อมูลผิดพลาด: ' + e.message); 
        }
    }
}

// ================= Dashboard Analytics System =================
function setDashboardRoundFilter(round) {
    currentDashboardRoundFilter = round;
    loadDashboardStats();
}

async function loadDashboardStats() {
    try {
        const filterRound = currentDashboardRoundFilter;
        const res = await fetch(`/api/dashboard-stats${filterRound ? '?round=' + filterRound : ''}`);
        const data = await res.json();
        
        const filterContainer = document.getElementById('dash_round_filter_container');
        if (filterContainer && data.maxRound !== undefined) {
            let btnHtml = `<span class="text-primary" style="font-weight: bold; font-size: 14px; margin-right: 5px;">🔍 เลือกรอบ PM:</span>`;
            btnHtml += `<button class="filter-btn ${filterRound === '' ? 'active' : ''}" onclick="setDashboardRoundFilter('')">รวมทั้งหมด</button>`;
            
            for (let i = 1; i <= data.maxRound; i++) {
                btnHtml += `<button class="filter-btn ${String(filterRound) === String(i) ? 'active' : ''}" onclick="setDashboardRoundFilter('${i}')">รอบที่ ${i}</button>`;
            }
            filterContainer.innerHTML = btnHtml;
        }

        document.getElementById('dash_total_pm').innerText = data.totalPMs;
        window.currentUniqueStations = data.uniqueStations; 
        window.globalStationPmCounts = data.stationPmCounts; 

        document.getElementById('dash_unique_station').innerText = data.uniqueStations;
        document.getElementById('dash_defects').innerText = data.totalDefects;
        document.getElementById('dash_defect_rate').innerText = data.defectRate + '%';
        
        const tbody = document.getElementById('dash_recent_table');
        tbody.innerHTML = '';
        if (data.recentPMs.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" class="center text-muted">ยังไม่มีข้อมูลการดำเนินการ</td></tr>';
        } else {
            data.recentPMs.forEach(pm => {
                tbody.innerHTML += `<tr><td class="center text-primary" style="font-weight:bold;">${pm.pmRound}</td><td class="center text-muted">${pm.pmDate}</td><td class="center"><b>${pm.serialNo}</b></td><td>${pm.location}</td><td class="center text-muted">${pm.expressway}</td></tr>`;
            });
        }
        
        updateDashboardProgress();
        renderDefectChart(data.defectBreakdown); 

    } catch (error) { console.error("โหลดข้อมูล Dashboard ไม่ได้", error); }
}

function updateDashboardProgress() {
    if (!globalStationsData || globalStationsData.length === 0) return;
    const uniqueLocationsCount = new Set(globalStationsData.map(st => st.location)).size;
    const total = uniqueLocationsCount; 

    const targetElement = document.getElementById('dash_total_station');
    if(targetElement) {
        targetElement.innerText = total;
        if(total > 0) {
            const pct = ((window.currentUniqueStations / total) * 100).toFixed(1);
            document.getElementById('dash_progress_percent').innerText = pct;
        } else {
            document.getElementById('dash_progress_percent').innerText = '0';
        }
    }
}

function renderDefectChart(breakdown) {
    const ctx = document.getElementById('defectChart').getContext('2d');
    const labels = Object.keys(breakdown);
    const dataValues = Object.values(breakdown);
    const hasDefects = dataValues.some(val => val > 0);

    if (!hasDefects) {
        document.getElementById('defectChart').style.display = 'none';
        document.getElementById('no_defect_msg').style.display = 'block';
        return;
    } else {
        document.getElementById('defectChart').style.display = 'block';
        document.getElementById('no_defect_msg').style.display = 'none';
    }

    if(defectChartInstance) defectChartInstance.destroy();

    defectChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [{
                label: 'จำนวนรายการที่พบการชำรุด (ครั้ง)',
                data: dataValues,
                backgroundColor: '#ef4444',
                borderRadius: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            scales: {
                y: { beginAtZero: true, ticks: { stepSize: 1 } }
            },
            plugins: {
                legend: { display: false } 
            }
        }
    });
}

// ================= Station Data Controller =================
async function fetchStationsForTable() {
    try {
        const statsRes = await fetch('/api/dashboard-stats');
        const statsData = await statsRes.json();
        window.globalStationPmCounts = statsData.stationPmCounts;
    } catch(e){}

    const res = await fetch('/api/stations'); 
    globalStationsData = await res.json();
    const tbody = document.getElementById('station_table_body'); 
    tbody.innerHTML = '';
    if(globalStationsData.length === 0) tbody.innerHTML = '<tr><td colspan="8" class="center text-muted">ไม่มีข้อมูลจุดติดตั้ง</td></tr>';
    
    globalStationsData.forEach((st, index) => {
        const pmCount = window.globalStationPmCounts[st.location] || 0;
        
        let statusBadge = pmCount > 0 
            ? `<span style="background: rgba(34, 197, 94, 0.15); color: #4ade80; border: 1px solid rgba(34, 197, 94, 0.3); padding: 5px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; display: inline-block;">✅ ทำแล้ว (${pmCount} รอบ)</span>`
            : `<span style="background: rgba(239, 68, 68, 0.15); color: #f87171; border: 1px solid rgba(239, 68, 68, 0.3); padding: 5px 12px; border-radius: 20px; font-weight: bold; font-size: 12px; display: inline-block;">⏳ รอเข้า PM</span>`;
            
        tbody.innerHTML += `
            <tr style="border-bottom: 1px solid var(--border-color);">
                <td class="center text-muted" style="font-weight:bold;">${st.stationId !== 99999 ? st.stationId : index+1}</td>
                <td style="font-weight: 500; font-size: 14px;">${st.location}</td>
                <td class="center"><span style="background: var(--bg-main); padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border-color); font-family: monospace; color: var(--text-primary); letter-spacing: 0.5px;">${st.serialNo}</span></td>
                <td class="center text-muted">${st.expressway}</td>
                <td class="center"><span style="background: var(--border-color); color: var(--text-main); padding: 3px 10px; border-radius: 12px; font-size: 11px;">${st.department}</span></td>
                <td class="center"><span style="color: var(--text-warning); font-weight: 800; background: rgba(251, 191, 36, 0.1); padding: 4px 8px; border-radius: 4px;">${st.tor || '-'}</span></td>
                <td class="center">${statusBadge}</td>
                <td class="center">
                    <div style="display: flex; justify-content: center; gap: 6px;">
                        <button class="btn btn-yellow" style="padding: 6px 10px; font-size: 12px; border-radius: 6px;" onclick="openStationModal(${st.rowIndex}, '${st.location}', '${st.serialNo}', '${st.expressway}', '${st.department}', '${st.tor || ''}')" title="แก้ไข">✏️ แก้ไข</button> 
                        <button class="btn btn-red" style="padding: 6px 10px; font-size: 12px; border-radius: 6px;" onclick="deleteStation(${st.rowIndex})" title="ลบ">🗑️ ลบ</button>
                    </div>
                </td>
            </tr>`;
    });
    updatePMFormDropdowns();
    populatePlanLocation(); 
    updateDashboardProgress(); 
}

function openStationModal(r=null, l='', s='', e='', d='', t='') { 
    editingRowIndex = r; 
    document.getElementById('modal_title').textContent = r ? 'แก้ไขข้อมูลจุดติดตั้ง' : 'เพิ่มจุดติดตั้งใหม่'; 
    document.getElementById('st_location').value = l; 
    document.getElementById('st_serial').value = s; 
    document.getElementById('st_expressway').value = e; 
    document.getElementById('st_department').value = d; 
    document.getElementById('st_tor').value = t;
    document.getElementById('stationModal').style.display = 'flex'; 
}

function closeStationModal() { document.getElementById('stationModal').style.display = 'none'; }

async function saveStation() {
    const data = { 
        location: document.getElementById('st_location').value, 
        serialNo: document.getElementById('st_serial').value, 
        expressway: document.getElementById('st_expressway').value, 
        department: document.getElementById('st_department').value,
        tor: document.getElementById('st_tor').value
    };
    if(!data.location || !data.serialNo) return alert('กรอกตำแหน่งและหมายเลขให้ครบถ้วน');
    await fetch(editingRowIndex ? `/api/stations/${editingRowIndex}` : '/api/stations', { method: editingRowIndex ? 'PUT' : 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
    alert('บันทึกสำเร็จ'); closeStationModal(); fetchStationsForTable();
}

async function deleteStation(r) { if(confirm('ต้องการลบ?')) { await fetch(`/api/stations/${r}`, {method: 'DELETE'}); alert('ลบสำเร็จ'); fetchStationsForTable(); } }

// ================= PM Data & Formulation System =================
function renderChecklistStructure() {
    document.getElementById('form_pm_date').valueAsDate = new Date();
    const formTbody = document.getElementById('form_checklistBody');
    formTbody.innerHTML = '';
    
    itemsForm.forEach(i => {
        let vHTML = ""; let dHTML = i.desc;
        if(i.hasVolt) {
            if(i.type==='single') { vHTML = `<div class="volt-container">⚡ วัดแรงดันไฟฟ้าได้: <input type="text" class="volt-input" id="volt_${i.id}" placeholder="ระบุ"> V</div>`; dHTML = dHTML.replace("<span class='volt-val'>{v}</span> V<br>", ""); }
            else if(i.type==='dual') { vHTML = `<div class="volt-container">⚡ ขาเข้า (In): <input type="text" class="volt-input" id="volt_${i.id}_in" placeholder="ระบุ"> V</div><div class="volt-container">⚡ ขาออก (Out): <input type="text" class="volt-input" id="volt_${i.id}_out" placeholder="ระบุ"> V</div>`; dHTML = dHTML.replace("<span class='volt-val'>{vIn}</span> V<br>ตรวจสอบแรงดันไฟฟ้าขาออก (Output) <span class='volt-val'>{vOut}</span> V", ""); }
        }
        formTbody.innerHTML += `<tr>${i.device?`<td class="center" rowspan="${i.rowSpan}"><b>${i.device}</b></td>`:''}<td>${i.task}</td><td><span>${dHTML}</span>${vHTML}</td><td class="center"><input type="radio" name="status_${i.id}" value="1" checked></td><td class="center"><input type="radio" name="status_${i.id}" value="0"></td><td class="center text-muted" style="font-weight: bold;">${i.note}</td></tr>`;
    });
}

function updatePMFormDropdowns() {
    const selLoc = document.getElementById('form_select_location'), selSer = document.getElementById('form_select_serial');
    if(!selLoc || !selSer) return;
    selLoc.innerHTML = '<option value="">-- เลือกค้นหาจากชื่อตำแหน่ง --</option>'; selSer.innerHTML = '<option value="">-- เลือกค้นหาจากหมายเลข --</option>';
    globalStationsData.forEach((st, idx) => { selLoc.innerHTML+=`<option value="${idx}">${st.location}</option>`; selSer.innerHTML+=`<option value="${idx}">${st.serialNo}</option>`; });
}

function updateFormDetails() { 
    const idx = document.getElementById('form_select_location').value; 
    document.getElementById('form_expressway').value = idx ? globalStationsData[idx].expressway : ""; 
    document.getElementById('form_tor').value = idx ? globalStationsData[idx].tor : "";
}

// ================= PM Editing Functions =================
let isEditMode = false;
function togglePmMode() {
    const mode = document.getElementById('pm_mode_select').value;
    if(mode === 'new') {
        isEditMode = false;
        document.getElementById('pm_edit_select').style.display = 'none';
        document.getElementById('btnSubmit').style.display = 'block'; document.getElementById('btnUpdate').style.display = 'none'; document.getElementById('btnDelete').style.display = 'none';
        document.getElementById('pmForm').reset(); document.getElementById('form_pm_date').valueAsDate = new Date();
        document.querySelectorAll('.preview-container').forEach(el => el.innerHTML = '');
    } else {
        isEditMode = true;
        document.getElementById('pm_edit_select').style.display = 'block';
        document.getElementById('btnSubmit').style.display = 'none'; document.getElementById('btnUpdate').style.display = 'block'; document.getElementById('btnDelete').style.display = 'block';
        loadSavedReportsForEdit();
    }
}

async function loadSavedReportsForEdit() {
    try {
        const res = await fetch('/api/reports-list'); const data = await res.json();
        const sel = document.getElementById('pm_edit_select');
        sel.innerHTML = '<option value="">-- โปรดเลือกใบรายงาน PM ที่ต้องการแก้ไข --</option>';
        data.reverse().forEach(r => sel.innerHTML += `<option value="${r.rowNumber}">[รอบที่ ${r.pmRound}] - ${r.pmDate} ตำแหน่ง: ${r.location} (${r.serialNo})</option>`);
    } catch(e){}
}

async function loadPmForEdit() {
    const rowNum = document.getElementById('pm_edit_select').value; if(!rowNum) return;
    const res = await fetch(`/api/get-pm-by-row?rowNumber=${rowNum}`); const row = (await res.json()).data;
    document.getElementById('edit_row_number').value = rowNum;
    const dParts = row[1].split('/'); if(dParts.length === 3) document.getElementById('form_pm_date').value = `${dParts[2]-543}-${dParts[1]}-${dParts[0]}`;
    const stIndex = globalStationsData.findIndex(s => s.serialNo === row[3]);
    if(stIndex !== -1) { document.getElementById('form_select_location').value = stIndex; document.getElementById('form_select_serial').value = stIndex; updateFormDetails(); }

    let dIdx = 6;
    itemsForm.forEach(i => {
        let sVal = row[dIdx++]; if(sVal) document.querySelector(`input[name="status_${i.id}"][value="${sVal}"]`).checked = true;
        if(i.hasVolt) {
            if(i.type==='single') document.getElementById(`volt_${i.id}`).value = row[dIdx++] || "";
            else if(i.type==='dual') { document.getElementById(`volt_${i.id}_in`).value = row[dIdx++] || ""; document.getElementById(`volt_${i.id}_out`).value = row[dIdx++] || ""; }
        }
    });

    document.getElementById('form_tor').value = row[28] || "";
    
    // เก็บชื่อไฟล์รูปเก่าไว้ใน input ซ่อน
    const oldSetup = row[23] || "";
    const oldDevice = row[24] || "";
    const oldProcess = row[25] || "";
    const oldOther = row[26] || "";
    
    document.getElementById('old_img_setup').value = oldSetup; 
    document.getElementById('old_img_device').value = oldDevice;
    document.getElementById('old_img_process').value = oldProcess; 
    document.getElementById('old_img_other').value = oldOther;
    document.getElementById('form_additional_comment').value = row[27] && row[27] !== "-" ? row[27] : "";
    
    // เคลียร์รูปตัวอย่างก่อนหน้าออก
    document.querySelectorAll('.preview-container').forEach(el => el.innerHTML = '');

    // ฟังก์ชันเสริมสำหรับโหลดรูปเก่ามาแสดงในช่อง Preview
    const loadOldPreviews = (imgString, previewId) => {
        if (imgString && imgString !== "-") {
            const container = document.getElementById(previewId);
            const files = imgString.split(',');
            files.forEach(f => {
                const fTrimmed = f.trim();
                if (fTrimmed) {
                    const imgSrc = fTrimmed.startsWith('http') ? fTrimmed : `/uploads/${fTrimmed}`;
                    // สร้าง Element รูปภาพเก่า (ใส่ขอบเหลืองเพื่อให้รู้ว่าเป็นรูปเดิม)
                    const imgEl = document.createElement('img');
                    imgEl.src = imgSrc;
                    imgEl.style.border = '2px solid #eab308'; // กรอบสีเหลืองสำหรับรูปเก่า
                    imgEl.style.opacity = '0.9';
                    imgEl.title = 'รูปภาพเดิมที่เคยบันทึกไว้';
                    container.appendChild(imgEl);
                }
            });
        }
    };

    // สั่งโหลดรูปเก่าเข้ากล่อง Preview ทั้ง 4 กล่อง
    loadOldPreviews(oldSetup, 'preview_setup');
    loadOldPreviews(oldDevice, 'preview_device');
    loadOldPreviews(oldProcess, 'preview_process');
    loadOldPreviews(oldOther, 'preview_other');
}

function buildFormData() {
    const idx = document.getElementById('form_select_location').value;
    if(!idx) { alert("กรุณาเลือกตำแหน่งของสถานี"); return null; }
    const volt_7 = document.getElementById(`volt_7`).value.trim(), volt_8_in = document.getElementById(`volt_8_in`).value.trim(), volt_8_out = document.getElementById(`volt_8_out`).value.trim(), volt_10 = document.getElementById(`volt_10`).value.trim();
    if(!volt_7 || !volt_8_in || !volt_8_out || !volt_10) { alert("⚠️ กรุณากรอกแรงดันไฟฟ้าให้ครบ"); return null; }

    const formData = new FormData();
    const st = globalStationsData[idx], rawDate = new Date(document.getElementById('form_pm_date').value);
    formData.append('pmDate', `${String(rawDate.getDate()).padStart(2, '0')}/${String(rawDate.getMonth() + 1).padStart(2, '0')}/${rawDate.getFullYear() + 543}`);
    formData.append('location', st.location); formData.append('expressway', st.expressway); formData.append('serialNo', st.serialNo); formData.append('department', st.department || '-');
    formData.append('tor', document.getElementById('form_tor').value || '-');
    formData.append('additionalComment', document.getElementById('form_additional_comment').value);

    const checklistData = {
        status_1: document.querySelector(`input[name="status_1"]:checked`).value, status_2: document.querySelector(`input[name="status_2"]:checked`).value,
        status_3: document.querySelector(`input[name="status_3"]:checked`).value, status_4: document.querySelector(`input[name="status_4"]:checked`).value,
        status_5: document.querySelector(`input[name="status_5"]:checked`).value, status_6: document.querySelector(`input[name="status_6"]:checked`).value,
        status_7: document.querySelector(`input[name="status_7"]:checked`).value, volt_7: volt_7,
        status_8: document.querySelector(`input[name="status_8"]:checked`).value, volt_8_in: volt_8_in, volt_8_out: volt_8_out,
        status_9: document.querySelector(`input[name="status_9"]:checked`).value, status_10: document.querySelector(`input[name="status_10"]:checked`).value, volt_10: volt_10,
        status_11: document.querySelector(`input[name="status_11"]:checked`).value, status_12: document.querySelector(`input[name="status_12"]:checked`).value, status_13: document.querySelector(`input[name="status_13"]:checked`).value
    };
    formData.append('checklistData', JSON.stringify(checklistData));

    ['img_setup', 'img_device', 'img_process', 'img_other'].forEach(id => { const files = document.getElementById(id).files; for(let i=0; i<files.length; i++) formData.append(id, files[i]); });
    return formData;
}

// ================= Image Preview System =================
function previewImages(input, previewId) {
    const previewContainer = document.getElementById(previewId);
    previewContainer.innerHTML = ''; 
    
    if (input.files) {
        Array.from(input.files).forEach(file => {
            if (file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = function(e) {
                    const img = document.createElement('img');
                    img.src = e.target.result; 
                    previewContainer.appendChild(img);
                }
                reader.readAsDataURL(file);
            }
        });
    }
}

// ================= PDF & Reports Rendering Engine =================
async function loadSavedReports() { 
    try { 
        const res = await fetch('/api/reports-list'); 
        allReportsData = (await res.json()).reverse(); 
        updateFilters(); 
        
        if(document.getElementById('section_dashboard').classList.contains('active')) {
            renderCalendar();
        }
    } catch(e){} 
}

function updateFilters() {
    const rSel = document.getElementById('search_round'), dSel = document.getElementById('search_date'), lSel = document.getElementById('search_location');
    if(!dSel || !lSel || !rSel) return;
    
    const sR = rSel.value, sD = dSel.value, sL = lSel.value; 
    let vR = new Set(), vD = new Set(), vL = new Set();
    
    allReportsData.forEach(r => { 
        const lStr = `ตำแหน่ง: ${r.location} (หมายเลข: ${r.serialNo})`; 
        vR.add(r.pmRound);
        if ((!sR || String(r.pmRound) === sR) && (!sL || lStr === sL)) vD.add(r.pmDate); 
        if ((!sR || String(r.pmRound) === sR) && (!sD || r.pmDate === sD)) vL.add(lStr); 
    });
    
    rSel.innerHTML = '<option value="">-- ทุกรอบ --</option>'; Array.from(vR).sort((a,b)=> a-b).forEach(r => rSel.innerHTML += `<option value="${r}">รอบที่ ${r}</option>`); if(vR.has(parseInt(sR) || sR)) rSel.value = sR;
    dSel.innerHTML = '<option value="">-- ทุกวันที่ --</option>'; Array.from(vD).sort((a,b)=> { const p=(d)=>{let x=d.split('/');return x.length===3?x[2]*10000+x[1]*100+parseInt(x[0]):0;}; return p(b)-p(a); }).forEach(d => dSel.innerHTML += `<option value="${d}">${d}</option>`); if(vD.has(sD)) dSel.value = sD;
    lSel.innerHTML = '<option value="">-- ทุกตำแหน่ง --</option>'; Array.from(vL).sort().forEach(l => lSel.innerHTML += `<option value="${l}">${l}</option>`); if(vL.has(sL)) lSel.value = sL;
    
    currentFilteredReports = allReportsData.filter(r => 
        (!sR || String(r.pmRound) === sR) && 
        (!sD || r.pmDate === sD) && 
        (!sL || `ตำแหน่ง: ${r.location} (หมายเลข: ${r.serialNo})` === sL)
    );
    
    if (sortConfig.key) { sortSideTable(sortConfig.key, true); } else { renderSideTable(); }
}

function sortSideTable(key, keepDirection = false) {
    if (!keepDirection) {
        if (sortConfig.key === key) { sortConfig.asc = !sortConfig.asc; } else { sortConfig.key = key; sortConfig.asc = true; }
    }
    
    currentFilteredReports.sort((a, b) => {
        let valA = getSortValue(a, key);
        let valB = getSortValue(b, key);
        if (valA < valB) return sortConfig.asc ? -1 : 1;
        if (valA > valB) return sortConfig.asc ? 1 : -1;
        return 0;
    });
    renderSideTable();
}

function getSortValue(report, key) {
    if (key === 'stationId') {
        const stationMatch = globalStationsData.find(s => s.location === report.location);
        return stationMatch ? stationMatch.stationId : 99999;
    }
    if (key === 'date') {
        const parts = report.pmDate.split('/');
        return parts.length === 3 ? parseInt(parts[2]) * 10000 + parseInt(parts[1]) * 100 + parseInt(parts[0]) : 0;
    }
    if (key === 'serial') return report.serialNo.toLowerCase();
    if (key === 'location') return report.location.toLowerCase();
    if (key === 'tor') {
        let torVal = (report.tor && report.tor !== '-') ? report.tor : '';
        if (!torVal) {
            const stationMatch = globalStationsData.find(s => s.location === report.location);
            torVal = (stationMatch && stationMatch.tor && stationMatch.tor !== '-') ? stationMatch.tor : '-';
        }
        const num = parseFloat(torVal);
        return isNaN(num) ? torVal.toLowerCase() : num;
    }
    return '';
}

function renderSideTable() {
    const sideTbody = document.getElementById('side_report_list_table_body');
    if(!sideTbody) return;
    sideTbody.innerHTML = '';
    
    const sel = document.getElementById('select_report'); 
    sel.innerHTML = currentFilteredReports.length ? '' : '<option value="" disabled>-- ไม่พบรายการ --</option>';
    
    if(currentFilteredReports.length === 0) {
        sideTbody.innerHTML = '<tr><td colspan="6" class="center text-muted" style="padding: 20px;">ไม่มีข้อมูลใบงาน</td></tr>';
    } else {
        currentFilteredReports.forEach(r => {
            sel.innerHTML += `<option value="${r.rowNumber}">[รอบที่ ${r.pmRound} - ${r.pmDate}] ตำแหน่ง: ${r.location}</option>`;
            
            let displayTor = (r.tor && r.tor !== '-') ? r.tor : '';
            let stId = 99999;
            const stationMatch = globalStationsData.find(s => s.location === r.location);
            
            if (stationMatch) {
                if (!displayTor) displayTor = (stationMatch.tor && stationMatch.tor !== '-') ? stationMatch.tor : '-';
                stId = stationMatch.stationId;
            }
            
            sideTbody.innerHTML += `
                <tr class="clickable-row">
                    <td class="center text-primary" style="font-weight: bold;" title="เรียงตาม Station ID">${displayTor}</td>
                    <td class="center">${r.pmRound}</td>
                    <td class="center">${r.pmDate}</td>
                    <td class="center clickable-text" onclick="viewReportAsPDF('${r.rowNumber}')" title="คลิกเพื่อเปิดดู">${r.serialNo}</td>
                    <td class="clickable-text" onclick="viewReportAsPDF('${r.rowNumber}')" title="คลิกเพื่อเปิดดู">${r.location}</td>
                    <td class="center">
                        <div style="display: flex; justify-content: center; gap: 4px;">
                            <button class="btn btn-blue" style="padding: 4px 6px; font-size: 11px;" onclick="viewReportAsPDF('${r.rowNumber}')" title="เปิดดู PDF">📄</button>
                            <button class="btn btn-yellow" style="padding: 4px 6px; font-size: 11px;" onclick="editReportFromList('${r.rowNumber}')" title="แก้ไขใบงานนี้">✏️</button>
                            <button class="btn btn-red" style="padding: 4px 6px; font-size: 11px;" onclick="deleteReportFromList('${r.rowNumber}')" title="ลบใบงานนี้">🗑️</button>
                        </div>
                    </td>
                </tr>`;
        });
    }

    document.getElementById('th_sort_stationId').innerHTML = `เลข TOR ${sortConfig.key === 'stationId' ? (sortConfig.asc ? '🔼' : '🔽') : '↕️'}`;
    document.getElementById('th_sort_date').innerHTML = `วันที่ ${sortConfig.key === 'date' ? (sortConfig.asc ? '🔼' : '🔽') : '↕️'}`;
    document.getElementById('th_sort_serial').innerHTML = `หมายเลข ${sortConfig.key === 'serial' ? (sortConfig.asc ? '🔼' : '🔽') : '↕️'}`;
    document.getElementById('th_sort_location').innerHTML = `ตำแหน่ง (Location) ${sortConfig.key === 'location' ? (sortConfig.asc ? '🔼' : '🔽') : '↕️'}`;
}

function clearSearch() { document.getElementById('search_round').value = ""; document.getElementById('search_date').value = ""; document.getElementById('search_location').value = ""; updateFilters(); }

async function fetchReportData() {
    const rowNum = document.getElementById('select_report').value;
    if(!rowNum) return alert("กรุณาเลือกใบรายงานที่ต้องการเปิดดูครับ");
    
    document.getElementById('empty_pdf_state').style.display = 'none';
    document.getElementById('page1').style.display = 'flex';
    document.getElementById('page2').style.display = 'flex';
    document.getElementById('page3').style.display = 'flex';
    
    document.body.classList.remove('print-all-mode');
    document.getElementById('bulk_print_container').innerHTML = "";
    
    const res = await fetch(`/api/get-pm-by-row?rowNumber=${rowNum}`); const row = (await res.json()).data;
    
    const hHTML = `
    <table style="margin-bottom: 15px; width: 100%; border-collapse: collapse;">
        <tr>
            <td rowspan="2" class="bg-gray" style="width:15%; text-align: center; vertical-align: middle;">จุดติดตั้ง</td>
            <td class="bg-gray" style="width:15%; text-align: center; vertical-align: middle;">ตำแหน่ง</td>
            <td style="width:35%; text-align: center; vertical-align: middle;">${row[2]||'-'}</td>
            <td class="bg-gray" style="width:15%; text-align: center; vertical-align: middle;">วันที่ดำเนินการ</td>
            <td style="width:20%; text-align: center; vertical-align: middle;">${row[1]||'-'}</td>
        </tr>
        <tr>
            <td class="bg-gray" style="text-align: center; vertical-align: middle;">หมายเลข</td>
            <td style="text-align: center; vertical-align: middle;">${row[3]||'-'}</td>
            <td class="bg-gray" style="text-align: center; vertical-align: middle;">สายทางพิเศษ</td>
            <td style="text-align: center; vertical-align: middle;">${row[4]||'-'}</td>
        </tr>
    </table>`;
    
    document.getElementById('header_page1').innerHTML = document.getElementById('header_page2').innerHTML = document.getElementById('header_page3').innerHTML = hHTML;
    
    const safeDate = (row[1] || '').replace(/\//g, '-'); 
    const locName = row[2] || 'ไม่ระบุ';
    document.title = `รายงาน_PM_${locName}_${safeDate}`;

    const tbody = document.getElementById('report_checklist'); tbody.innerHTML = ""; let dIdx = 6; 
    itemsForm.forEach(i => {
        let sV = row[dIdx++], iN = sV==="1"?"☑":"☐", iD = sV==="0"?"☑":"☐", dH = i.desc;
        if(i.hasVolt) { 
            if(i.type==='single') dH = dH.replace("<span class='volt-val'>{v}</span> V<br>", `วัดแรงดันไฟฟ้าได้ <span class='volt-val'>${row[dIdx++]||'-'}</span> V<br>`); 
            else if(i.type==='dual') { dH = dH.replace("<span class='volt-val'>{vIn}</span> V<br>ตรวจสอบแรงดันไฟฟ้าขาออก (Output) <span class='volt-val'>{vOut}</span> V", `ขาเข้า <span class='volt-val'>${row[dIdx++]||'-'}</span> V, ขาออก <span class='volt-val'>${row[dIdx++]||'-'}</span> V`); } 
        }
        tbody.innerHTML += `<tr>${i.device?`<td class="center" rowspan="${i.rowSpan}"><b>${i.device}</b></td>`:''}<td>${i.task}</td><td>${dH}</td><td class="center" style='font-size:14px;'>${iN}</td><td class="center" style='font-size:14px;'>${iD}</td><td class="center">${i.note}</td></tr>`;
    });

    document.getElementById('report_additional_comment_text').innerText = row[27] && row[27] !== "-" ? row[27] : "-";

    const renderGrid = (bId, sId, fStr) => {
        const b = document.getElementById(bId), s = document.getElementById(sId); 
        b.innerHTML = "";
        const fs = fStr ? fStr.split(",").map(f => f.trim()).filter(f => f && f !== '-') : [];
        if(!fs.length) { s.style.display = "none"; return; }
        
        s.style.display = "flex"; 
        let c=1, r=1; 
        if(fs.length===1){c=1;r=1;} else if(fs.length===2){c=2;r=1;} else if(fs.length<=4){c=2;r=2;} else if(fs.length<=6){c=3;r=2;} else if(fs.length<=8){c=4;r=2;} else if(fs.length<=12){c=4;r=3;} else {c=4;r=Math.ceil(fs.length/4);}
        
        b.style.display="grid"; 
        b.style.gridTemplateColumns=`repeat(${c}, minmax(0, 1fr))`; 
        b.style.gridTemplateRows=`repeat(${r}, minmax(0, 1fr))`; 
        b.style.gap="8px";
        b.style.justifyItems="center"; b.style.alignItems="center";

        fs.forEach(f => { 
            const imgSrc = f.startsWith('http') ? f : `/uploads/${f}`;
            b.innerHTML += `<div style="display: flex; justify-content: center; align-items: center; width: 100%; height: 100%;"><img src="${imgSrc}"></div>`; 
        }); 
        s.style.flex = r; 
    };
    
    renderGrid('photo_setup', 'section_setup', row[23]); renderGrid('photo_device', 'section_device', row[24]);
    renderGrid('photo_process', 'section_process', row[25]); renderGrid('photo_other', 'section_other', row[26]);
}

// ================= Bulk Report Batch System =================
async function loadAllReportsToPreview() {
    if (currentFilteredReports.length === 0) return alert("ไม่พบรายการใบงานตามเงื่อนไขที่เลือกในขณะนี้");
    
    document.getElementById('empty_pdf_state').style.display = 'none';
    document.getElementById('page1').style.display = 'none';
    document.getElementById('page2').style.display = 'none';
    document.getElementById('page3').style.display = 'none';
    
    const container = document.getElementById('bulk_print_container');
    container.innerHTML = '<h3 style="text-align:center; padding: 30px; color: #fff;" class="no-print">🔄 กำลังจัดเตรียมโครงสร้างหน้าเอกสารทั้งหมด... กรุณารอสักครู่</h3>';
    
    document.body.classList.add('print-all-mode');
    container.style.display = 'flex';

    for (const report of currentFilteredReports) {
        try {
            const res = await fetch(`/api/get-pm-by-row?rowNumber=${report.rowNumber}`);
            const result = await res.json();
            if (!result.found) continue;
            
            const row = result.data;
            const hHTML = `
            <table style="margin-bottom: 15px; width: 100%; border-collapse: collapse;">
                <tr>
                    <td rowspan="2" class="bg-gray" style="width:15%; text-align: center; vertical-align: middle;">จุดติดตั้ง</td>
                    <td class="bg-gray" style="width:15%; text-align: center; vertical-align: middle;">ตำแหน่ง</td>
                    <td style="width:35%; text-align: center; vertical-align: middle;">${row[2]||'-'}</td>
                    <td class="bg-gray" style="width:15%; text-align: center; vertical-align: middle;">วันที่ดำเนินการ</td>
                    <td style="width:20%; text-align: center; vertical-align: middle;">${row[1]||'-'}</td>
                </tr>
                <tr>
                    <td class="bg-gray" style="text-align: center; vertical-align: middle;">หมายเลข</td>
                    <td style="text-align: center; vertical-align: middle;">${row[3]||'-'}</td>
                    <td class="bg-gray" style="text-align: center; vertical-align: middle;">สายทางพิเศษ</td>
                    <td style="text-align: center; vertical-align: middle;">${row[4]||'-'}</td>
                </tr>
            </table>`;

            let checklistRowsHTML = "";
            let dIdx = 6;
            itemsForm.forEach(i => {
                let sV = row[dIdx++], iN = sV==="1"?"☑":"☐", iD = sV==="0"?"☑":"☐", dH = i.desc;
                if(i.hasVolt) { 
                    if(i.type==='single') dH = dH.replace("<span class='volt-val'>{v}</span> V<br>", `วัดแรงดันไฟฟ้าได้ <span class='volt-val'>${row[dIdx++]||'-'}</span> V<br>`); 
                    else if(i.type==='dual') { dH = dH.replace("<span class='volt-val'>{vIn}</span> V<br>ตรวจสอบแรงดันไฟฟ้าขาออก (Output) <span class='volt-val'>{vOut}</span> V", `ขาเข้า <span class='volt-val'>${row[dIdx++]||'-'}</span> V, ขาออก <span class='volt-val'>${row[dIdx++]||'-'}</span> V`); } 
                }
                checklistRowsHTML += `<tr>${i.device?`<td class="center" rowspan="${i.rowSpan}"><b>${i.device}</b></td>`:''}<td>${i.task}</td><td>${dH}</td><td class="center" style='font-size:14px;'>${iN}</td><td class="center" style='font-size:14px;'>${iD}</td><td class="center">${i.note}</td></tr>`;
            });

            const commentText = row[27] && row[27] !== "-" ? row[27] : "-";

            let p1 = document.createElement('div');
            p1.className = 'page bulk-page';
            p1.innerHTML = `
                <h2 style="text-align: center; width: 100%;">ระบบกล้องอ่านแผ่นป้ายทะเบียน (ALPR) และตู้ควบคุมกลางแจ้ง</h2>
                <h3 style="text-align: center; width: 100%;">รายงานการบำรุงรักษาอุปกรณ์ (Equipment PM)</h3>
                ${hHTML}
                <table style="margin-top: 0;">
                    <thead>
                        <tr>
                            <td class="bg-gray" style="width: 15%;">รายการอุปกรณ์</td>
                            <td class="bg-gray" style="width: 25%;">รายการตรวจสอบ</td>
                            <td class="bg-gray" style="width: 40%;">รายละเอียดการตรวจสอบ</td>
                            <td class="bg-gray" style="width: 5%;">ปกติ</td>
                            <td class="bg-gray" style="width: 5%;">ขัดข้อง</td>
                            <td class="bg-gray" style="width: 10%;">หมายเหตุ</td>
                        </tr>
                    </thead>
                    <tbody>${checklistRowsHTML}</tbody>
                </table>
                <div style="margin-top: 15px; padding: 10px; border: 1px solid #000; font-size: 12px; min-height: 45px;">
                    <b>ข้อความเพิ่มเติม / ปัญหาที่พบ:</b> <span>${commentText}</span>
                </div>
                <div class="signature-section">
                    <div class="sig-box">ลงชื่อ................................................<br>(นายชาริทัศน์ นาคประทุม)<br>วันที่........../........../..........<br>ผู้ปฏิบัติงาน</div>
                    <div class="sig-box">ลงชื่อ................................................<br>(นางสาวภิญญดา ศิริสาคร)<br>วันที่........../........../..........<br>ผู้ตรวจสอบ</div>
                </div>`;
            container.appendChild(p1);

            const makeBulkPhotoSection = (title, fStr) => {
                const fs = fStr ? fStr.split(",").map(f => f.trim()).filter(f => f && f !== '-') : [];
                if (!fs.length) return "";
                let c=1, r=1; 
                if(fs.length===1){c=1;r=1;} else if(fs.length===2){c=2;r=1;} else if(fs.length<=4){c=2;r=2;} else if(fs.length<=6){c=3;r=2;} else if(fs.length<=8){c=4;r=2;} else if(fs.length<=12){c=4;r=3;} else {c=4;r=Math.ceil(fs.length/4);}

                let imgGridHTML = "";
                fs.forEach(f => { 
                    const imgSrc = f.startsWith('http') ? f : `/uploads/${f}`;
                    imgGridHTML += `<div style="display: flex; justify-content: center; align-items: center; width: 100%; height: 100%;"><img src="${imgSrc}"></div>`; 
                });

                return `
                    <div class="photo-section" style="flex: ${r}; display: flex; flex-direction: column;">
                        <div class="photo-title">${title}</div>
                        <div class="photo-box" style="display: grid; grid-template-columns: repeat(${c}, minmax(0, 1fr)); grid-template-rows: repeat(${r}, minmax(0, 1fr)); gap: 8px; justify-items: center; align-items: center; flex: 1;">
                            ${imgGridHTML}
                        </div>
                    </div>`;
            };

            const setupHTML = makeBulkPhotoSection('ภาพรวมจุดติดตั้ง (เสา, กล้อง, และตู้)', row[23]);
            const deviceHTML = makeBulkPhotoSection('ภาพรวมอุปกรณ์', row[24]);
            if (setupHTML || deviceHTML) {
                let p2 = document.createElement('div');
                p2.className = 'page bulk-page';
                p2.innerHTML = `
                    <h2 style="text-align: center; width: 100%;">ระบบกล้องอ่านแผ่นป้ายทะเบียน (ALPR) และตู้ควบคุมกลางแจ้ง</h2>
                    <h3>รายงานภาพถ่ายการบำรุงรักษา (Photo Report)</h3>
                    ${hHTML}
                    ${setupHTML}
                    ${deviceHTML}`;
                container.appendChild(p2);
            }

            const processHTML = makeBulkPhotoSection('ภาพขณะดำเนินการ', row[25]);
            const otherHTML = makeBulkPhotoSection('ภาพอื่นๆ', row[26]);
            if (processHTML || otherHTML) {
                let p3 = document.createElement('div');
                p3.className = 'page bulk-page';
                p3.innerHTML = `
                    <h2 style="text-align: center; width: 100%;">ระบบกล้องอ่านแผ่นป้ายทะเบียน (ALPR) และตู้ควบคุมกลางแจ้ง</h2>
                    <h3>รายงานภาพถ่ายการบำรุงรักษา (Photo Report)</h3>
                    ${hHTML}
                    ${processHTML}
                    ${otherHTML}`;
                container.appendChild(p3);
            }

        } catch (err) { console.error("ล้มเหลวในการโหลดเนื้อหาแถว:", err); }
    }

    const loader = container.querySelector('.no-print');
    if(loader) loader.remove();
    alert(`โหลดตัวอย่างใบงานทั้งหมดจำนวน ${currentFilteredReports.length} รายการลงหน้าพรีวิวเรียบร้อยครับ!`);
}

async function printAllReports() {
    const container = document.getElementById('bulk_print_container');
    if (!container.children || container.children.length === 0 || !document.body.classList.contains('print-all-mode')) {
        await loadAllReportsToPreview();
    }
    setTimeout(() => {
        document.title = `ชุดรายงาน_PM_ทั้งหมด_เรียงตามวันที่_${new Date().toISOString().slice(0, 10)}`;
        window.print();
    }, 500);
}

// ================= Calendar System =================

// อัปเดตฟังก์ชันดึงรายชื่อเข้า Dropdown โดยโชว์เลข TOR และเรียงลำดับ
function populatePlanLocation() {
    const sel = document.getElementById('plan_location');
    if(!sel) return;
    sel.innerHTML = '<option value="">-- เลือกหมายเลข TOR เพื่อวางแผน --</option>';
    
    // เรียงลำดับตามเลข TOR
    let sortedStations = [...globalStationsData].sort((a, b) => {
        const numA = parseFloat(a.tor) || 9999;
        const numB = parseFloat(b.tor) || 9999;
        return numA - numB;
    });

    sortedStations.forEach(st => {
        let torLabel = st.tor && st.tor !== '-' ? `TOR ${st.tor}` : 'ไม่ระบุ TOR';
        sel.innerHTML += `<option value="${st.location}">[${torLabel}] - ${st.location}</option>`;
    });
}

function addPlannedPM() {
    const date = document.getElementById('plan_date').value;
    const loc = document.getElementById('plan_location').value;
    if(!date || !loc) return alert('กรุณาเลือกวันที่และตำแหน่งให้ครบถ้วน');

    let plans = JSON.parse(localStorage.getItem('planned_pms') || '[]');
    plans.push({ date, location: loc, id: Date.now() });
    localStorage.setItem('planned_pms', JSON.stringify(plans));
    renderCalendar();
    alert('บันทึกแผนงานเข้าสู่ปฏิทินสำเร็จ!');
}

function clearPlannedPM() {
    if(confirm('คุณต้องการลบ "แผนงานสีแดง" ที่บันทึกไว้ในปฏิทินทั้งหมดหรือไม่? (ไม่กระทบข้อมูลใบงานจริง)')) {
        localStorage.removeItem('planned_pms');
        renderCalendar();
    }
}

function renderCalendar() {
    const calendarEl = document.getElementById('calendar');
    
    // สำคัญ: ห้ามเรนเดอร์ถ้าหน้าแดชบอร์ดยังไม่แอคทีฟ ป้องกันปฏิทินหดหาย
    if (!calendarEl || calendarEl.offsetParent === null) return;

    let events = [];

    // ดึงใบงาน PM จริง (สีเขียว)
    allReportsData.forEach(r => {
        const dParts = r.pmDate.split('/');
        if (dParts.length === 3) {
            const year = parseInt(dParts[2]) - 543;
            const dateStr = `${year}-${dParts[1].padStart(2, '0')}-${dParts[0].padStart(2, '0')}`;
            
            let displayTor = (r.tor && r.tor !== '-') ? r.tor : '';
            if (!displayTor) {
                const stationMatch = globalStationsData.find(s => s.location === r.location);
                displayTor = (stationMatch && stationMatch.tor && stationMatch.tor !== '-') ? stationMatch.tor : 'ไม่ระบุ';
            }

            events.push({
                id: `actual_${r.rowNumber}`,
                // ตัดชื่อตำแหน่งออก เพื่อประหยัดพื้นที่
                title: `✅ [รอบ ${r.pmRound}] TOR: ${displayTor}`,
                start: dateStr,
                color: '#16a34a', 
                // เพิ่ม loc: r.location เข้าไป เพื่อให้ตอนคลิกยังแสดงชื่อตำแหน่งได้
                extendedProps: { type: 'actual', serial: r.serialNo, round: r.pmRound, loc: r.location }
            });
        }
    });

    // ดึงแผนงานจาก LocalStorage (สีแดง)
    let plans = JSON.parse(localStorage.getItem('planned_pms') || '[]');
    plans.forEach(p => {
        const pParts = p.date.split('-'); // YYYY-MM-DD
        const thYear = parseInt(pParts[0]) + 543;
        const thDateStr = `${parseInt(pParts[2])}/${parseInt(pParts[1])}/${thYear}`;

        // เช็คว่าในวันดังกล่าว ตำแหน่งนี้มีการออกใบงาน PM ไปหรือยัง
        const hasActual = allReportsData.some(r => r.location === p.location && r.pmDate === thDateStr);

        if (!hasActual) {
            // หาเลข TOR ของแผนงาน เพื่อแสดงผลในปฏิทิน
            let planTor = 'ไม่ระบุ';
            const planStation = globalStationsData.find(s => s.location === p.location);
            if (planStation && planStation.tor && planStation.tor !== '-') {
                planTor = planStation.tor;
            }

            events.push({
                id: `plan_${p.id}`,
                // แสดงผลเป็นเลข TOR แทนชื่อตำแหน่ง
                title: `📌 [แผน] TOR: ${planTor}`,
                start: p.date,
                color: '#dc2626', 
                extendedProps: { type: 'plan', loc: p.location }
            });
        }
    });

    if (pmCalendar) {
        pmCalendar.destroy();
    }

    // หน่วงเวลาเล็กน้อยเพื่อให้ DOM เตรียมพื้นที่เสร็จสมบูรณ์ 100%
    setTimeout(() => {
        pmCalendar = new FullCalendar.Calendar(calendarEl, {
            initialView: 'dayGridMonth',
            locale: 'th',
            height: 650, 
            events: events,
            eventClick: function(info) {
                // แก้ไขการดึงชื่อตำแหน่งจาก extendedProps แทน
                if(info.event.extendedProps.type === 'actual') {
                    alert(`✅ การปฏิบัติงานจริงเรียบร้อยแล้ว\n📍 ตำแหน่ง: ${info.event.extendedProps.loc}\n🏷️ หมายเลข: ${info.event.extendedProps.serial}\n📅 วันที่: ${info.event.start.toLocaleDateString('th-TH')}`);
                } else {
                    if(confirm(`📌 แผนงานยังไม่มีใบงาน PM!\n📍 ตำแหน่ง: ${info.event.extendedProps.loc}\n📅 วันที่วางแผน: ${info.event.start.toLocaleDateString('th-TH')}\n\nคุณต้องการลบแผนงานนี้หรือไม่?`)) {
                        let plans = JSON.parse(localStorage.getItem('planned_pms') || '[]');
                        plans = plans.filter(plan => plan.id != info.event.id.replace('plan_', ''));
                        localStorage.setItem('planned_pms', JSON.stringify(plans));
                        renderCalendar();
                    }
                }
            }
        });
        
        pmCalendar.render();
    }, 50);
}

// ================= Event Listeners Mount Point =================
document.addEventListener("DOMContentLoaded", () => {
    
    // โหลดและปรับใช้ธีมที่บันทึกไว้ใน LocalStorage ทันทีเมื่อเปิดเว็บ
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.getElementById('theme_selector').value = savedTheme;
    changeTheme(savedTheme);

    renderChecklistStructure();

    document.getElementById('form_select_location').addEventListener('change', function() { 
        document.getElementById('form_select_serial').value = this.value; 
        updateFormDetails(); 
    });
    document.getElementById('form_select_serial').addEventListener('change', function() { 
        document.getElementById('form_select_location').value = this.value; 
        updateFormDetails(); 
    });
    
    document.getElementById('search_round').addEventListener('change', updateFilters); 
    document.getElementById('search_date').addEventListener('change', updateFilters); 
    document.getElementById('search_location').addEventListener('change', updateFilters);

    document.getElementById('btnSubmit').addEventListener('click', async () => {
        const formData = buildFormData(); if(!formData) return;
        if(confirm('ยืนยันการบันทึกข้อมูลใหม่?')) {
            const btn = document.getElementById('btnSubmit');
            const originalText = btn.innerText;
            btn.innerText = "กำลังบันทึกข้อมูล...";
            btn.disabled = true;
            try {
                const res = await fetch('/api/submit-pm', { method: 'POST', body: formData });
                if(res.ok) { alert('บันทึกสำเร็จ!'); location.reload(); }
                else { alert('❌ เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ' + await res.text()); }
            } catch(e) { alert('❌ ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้: ' + e.message); }
            finally { btn.innerText = originalText; btn.disabled = false; }
        }
    });

    document.getElementById('btnUpdate').addEventListener('click', async () => {
        const formData = buildFormData(); if(!formData) return;
        formData.append('rowNumber', document.getElementById('edit_row_number').value);
        formData.append('old_img_setup', document.getElementById('old_img_setup').value);
        formData.append('old_img_device', document.getElementById('old_img_device').value);
        formData.append('old_img_process', document.getElementById('old_img_process').value);
        formData.append('old_img_other', document.getElementById('old_img_other').value);

        if(confirm('ยืนยันการอัปเดตแก้ไขข้อมูลนี้?')) {
            const btn = document.getElementById('btnUpdate');
            const originalText = btn.innerHTML;
            btn.innerHTML = '⏳ กำลังบันทึกการแก้ไข...';
            btn.disabled = true;
            try {
                const res = await fetch('/api/update-pm', { method: 'POST', body: formData });
                if(res.ok) { alert('อัปเดตข้อมูลสำเร็จ!'); location.reload(); }
                else { alert('❌ เกิดข้อผิดพลาดจากเซิร์ฟเวอร์: ' + await res.text()); }
            } catch(e) { alert('❌ ไม่สามารถเชื่อมต่อกับเซิร์ฟเวอร์ได้: ' + e.message); }
            finally { btn.innerHTML = originalText; btn.disabled = false; }
        }
    });

    document.getElementById('btnDelete').addEventListener('click', async () => {
        const rowNum = document.getElementById('edit_row_number').value; if(!rowNum) return alert('โปรดเลือกข้อมูลที่ต้องการลบก่อน');
        if(confirm('⚠️ ลบแล้วไม่สามารถกู้คืนได้ ยืนยันการลบประวัตินี้หรือไม่?')) {
            const res = await fetch(`/api/delete-pm/${rowNum}`, { method: 'DELETE' });
            if(res.ok) { alert('ลบประวัติสำเร็จ!'); location.reload(); }
        }
    });

    // App Initialization Orchestrator
    (async function initApp() {
        await fetchStationsForTable(); 
        await loadSavedReports(); 
        loadDashboardStats(); 
        
        const activeTab = localStorage.getItem('activeTab') || 'dashboard';
        switchTab(activeTab);
    })();
});