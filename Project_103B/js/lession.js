let lessons = JSON.parse(localStorage.getItem('lessons')) || [];
let subjects = JSON.parse(localStorage.getItem('subjects')) || [];
let editId = null;
let deleteId = null;

const tableBody = document.getElementById("lesson-table-body");
const lessonModal = new bootstrap.Modal(document.getElementById('lessonModal'));
const deleteModal = new bootstrap.Modal(document.getElementById('deleteLessonModal'));
const checkAll = document.getElementById("checkAll");

function showError(inputId, errorId) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (inputEl && errorEl) {
        inputEl.classList.add("is-invalid");
        errorEl.style.display = "block";
    }
}

function clearError(inputId, errorId) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (inputEl && errorEl) {
        inputEl.classList.remove("is-invalid");
        errorEl.style.display = "none";
    }
}

document.getElementById("lessonName")?.addEventListener("input", () => clearError("lessonName", "nameError"));
document.getElementById("lessonSubjectSelect")?.addEventListener("change", () => clearError("lessonSubjectSelect", "subjectError"));
document.getElementById("lessonDuration")?.addEventListener("input", () => clearError("lessonDuration", "durationError"));

function setupUserInfo() {
    const user = JSON.parse(localStorage.getItem('currentUser')) || JSON.parse(sessionStorage.getItem('currentUser'));
    if (user && user.email) {
        document.getElementById("userEmailDisplay").innerText = user.email;
    }
}

document.getElementById("confirmLogoutBtn").addEventListener("click", () => {
    sessionStorage.removeItem("currentUser");
    window.location.replace("./login.html");
});

function renderSubjectOptions() {
    const modalSelect = document.getElementById("lessonSubjectSelect");
    const filterSelect = document.getElementById("filterSubject");
    let options = '<option value="">Chọn môn học</option>';
    let filterOptions = '<option value="all">Tất cả môn học</option>';

    subjects.forEach(sub => {
        if (sub.status === 'active') {
            options += `<option value="${sub.name}">${sub.name}</option>`;
            filterOptions += `<option value="${sub.name}">${sub.name}</option>`;
        }
    });
    if (modalSelect) modalSelect.innerHTML = options;
    if (filterSelect) filterSelect.innerHTML = filterOptions;
}

function syncData() {
    const initialCount = lessons.length;
    lessons = lessons.filter(l => subjects.some(s => s.name === l.subjectName));
    if (lessons.length !== initialCount) {
        localStorage.setItem('lessons', JSON.stringify(lessons));
    }
}

function renderLessons(data = lessons) {
    syncData();
    tableBody.innerHTML = "";
    checkAll.checked = false;

    if (data.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="font-weight: bold; color: gray; padding: 20px;">Không tìm thấy môn học nào</td></tr>`;
        return;
    }

    data.forEach(item => {
        const isCompleted = item.status === 'completed';
        const rowHtml = `
            <tr>
                <td class="ps-4">
                    <input type="checkbox" class="form-check-input lesson-checkbox" 
                           data-id="${item.id}" ${isCompleted ? 'checked' : ''}>
                </td>
                <td>${item.name}</td>
                <td>${item.duration}</td>
                <td>
                    <span class="${isCompleted ? 'status-active' : 'status-inactive'}">
                        ● ${isCompleted ? 'Đã hoàn thành' : 'Chưa hoàn thành'}
                    </span>
                </td>
                <td class="text-center">
                    <button class="btn-action btn-delete" onclick="prepareDelete(${item.id})">
                        <img src="../assets/icons/rubbish.svg" alt="delete">
                    </button>
                    <button class="btn-action btn-edit" onclick="startEdit(${item.id})">
                        <img src="../assets/icons/pen.svg" alt="edit">
                    </button>
                </td>
            </tr>`;
        tableBody.innerHTML += rowHtml;
    });

    setupCheckboxEvents();
}

function setupCheckboxEvents() {
    const checkboxes = document.querySelectorAll(".lesson-checkbox");

    checkboxes.forEach(checkbox => {
        checkbox.addEventListener("change", function () {
            const lessonId = parseInt(this.getAttribute("data-id"));
            const index = lessons.findIndex(l => l.id === lessonId);

            if (index !== -1) {
                lessons[index].status = this.checked ? 'completed' : 'pending';
                localStorage.setItem('lessons', JSON.stringify(lessons));

                handleFilter();
            }
        });
    });
}

checkAll.addEventListener("change", function () {
    const checkboxes = document.querySelectorAll(".lesson-checkbox");
    const newStatus = this.checked ? 'completed' : 'pending';

    checkboxes.forEach(cb => cb.checked = this.checked);

    const currentTableIds = Array.from(checkboxes).map(cb => parseInt(cb.getAttribute("data-id")));

    lessons.forEach(lesson => {
        if (currentTableIds.includes(lesson.id)) {
            lesson.status = newStatus;
        }
    });

    localStorage.setItem('lessons', JSON.stringify(lessons));
    handleFilter(); 
    showToast(this.checked ? "Đã hoàn thành tất cả bài học đang hiện" : "Đã bỏ chọn tất cả");
});


document.getElementById("btnSaveLesson").addEventListener("click", () => {
    const nameEl = document.getElementById("lessonName");
    const subEl = document.getElementById("lessonSubjectSelect");
    const durEl = document.getElementById("lessonDuration");

    const name = nameEl.value.trim();
    const sub = subEl.value;
    const dur = durEl.value;

    let isValid = true;
    if (!name) { showError("lessonName", "nameError"); isValid = false; }
    if (!sub) { showError("lessonSubjectSelect", "subjectError"); isValid = false; }
    if (!dur || dur <= 0) { showError("lessonDuration", "durationError"); isValid = false; }

    if (!isValid) return;

    if (editId) {
        const idx = lessons.findIndex(l => l.id === editId);
        lessons[idx] = { ...lessons[idx], name, subjectName: sub, duration: dur };
    } else {
        lessons.unshift({ id: Date.now(), name, subjectName: sub, duration: dur, status: 'pending' });
    }
    localStorage.setItem('lessons', JSON.stringify(lessons));
    renderLessons();
    lessonModal.hide();
    showToast(editId ? "Cập nhật thành công" : "Thêm thành công");
});

window.prepareAddLesson = () => {
    editId = null;
    document.getElementById("lessonForm").reset();
    document.getElementById("lessonModalLabel").innerText = "Thêm mới bài học";
    clearError("lessonName", "nameError");
    clearError("lessonSubjectSelect", "subjectError");
    clearError("lessonDuration", "durationError");
};

window.startEdit = (id) => {
    const l = lessons.find(x => x.id === id);
    if (l) {
        editId = id;
        document.getElementById("lessonName").value = l.name;
        document.getElementById("lessonSubjectSelect").value = l.subjectName;
        document.getElementById("lessonDuration").value = l.duration;
        document.getElementById("lessonModalLabel").innerText = "Cập nhật bài học";
        
        clearError("lessonName", "nameError");
        clearError("lessonSubjectSelect", "subjectError");
        clearError("lessonDuration", "durationError");
        
        lessonModal.show();
    }
};

window.prepareDelete = (id) => { deleteId = id; deleteModal.show(); };
document.getElementById("confirmDeleteBtn").addEventListener("click", () => {
    lessons = lessons.filter(l => l.id !== deleteId);
    localStorage.setItem('lessons', JSON.stringify(lessons));
    renderLessons();
    deleteModal.hide();
    showToast("Xóa thành công");
});

function handleFilter() {
    const searchVal = document.getElementById("searchLesson").value.toLowerCase();
    const subjectVal = document.getElementById("filterSubject").value;

    const filtered = lessons.filter(l => {
        const matchSearch = l.name.toLowerCase().includes(searchVal);
        const matchSubject = subjectVal === "all" || l.subjectName === subjectVal;
        return matchSearch && matchSubject;
    });
    renderLessons(filtered);
}

document.getElementById("searchLesson").addEventListener("input", handleFilter);
document.getElementById("filterSubject").addEventListener("change", handleFilter);


function showToast(m) {
    if (typeof Toastify !== 'undefined') {
        Toastify({ text: m, duration: 2000, gravity: "top", position: "right", backgroundColor: "#0d6efd" }).showToast();
    }
}

let nameOrder = 'asc';
let durationOrder = 'asc';

function sortByName() {
    lessons.sort((a, b) => {
        return nameOrder === 'asc' 
            ? a.name.localeCompare(b.name, undefined, {numeric: true, sensitivity: 'base'})
            : b.name.localeCompare(a.name, undefined, {numeric: true, sensitivity: 'base'});
    });

    const icon = document.getElementById("iconSortName");
    if(icon) icon.className = nameOrder === 'asc' ? "fa-solid fa-arrow-down" : "fa-solid fa-arrow-up";
    
    nameOrder = (nameOrder === 'asc') ? 'desc' : 'asc';
    renderLessons();
}

function sortByDuration() {
    lessons.sort((a, b) => {
        return durationOrder === 'asc' 
            ? parseInt(a.duration) - parseInt(b.duration)
            : parseInt(b.duration) - parseInt(a.duration);
    });

    const icon = document.getElementById("iconSortDuration");
    if(icon) icon.className = durationOrder === 'asc' ? "fa-solid fa-arrow-up" : "fa-solid fa-arrow-down";

    durationOrder = (durationOrder === 'asc') ? 'desc' : 'asc';
    renderLessons();
}

document.getElementById("sortLessonName")?.addEventListener("click", sortByName);
document.getElementById("sortLessonDuration")?.addEventListener("click", sortByDuration);

setupUserInfo();
renderSubjectOptions();
renderLessons();