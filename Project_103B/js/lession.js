let lessons = JSON.parse(localStorage.getItem('lessons')) || [];
let subjects = JSON.parse(localStorage.getItem('subjects')) || [];
let editId = null;
let deleteId = null;
let currentPage = 1;
const itemsPerPage = 5;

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

// Cập nhật hàm Render để hỗ trợ phân trang
function renderLessons(data = lessons) {
    syncData();
    tableBody.innerHTML = "";
    checkAll.checked = false;

    const totalPages = Math.max(1, Math.ceil(data.length / itemsPerPage));
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const start = (currentPage - 1) * itemsPerPage;
    const pageData = data.slice(start, start + itemsPerPage);

    if (data.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="font-weight: bold; color: gray; padding: 20px;">Không tìm thấy bài học nào</td></tr>`;
        renderPagination(0, 0);
        return;
    }

    pageData.forEach(item => {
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
    renderPagination(totalPages, data.length);
}

function renderPagination(totalPages, totalItems) {
    const paginationEl = document.getElementById("paginationContainer");
    if (!paginationEl) return;
    paginationEl.innerHTML = "";
    if (totalItems === 0) return;

    const ul = document.createElement("ul");
    ul.className = "pagination justify-content-center border-0 gap-1 mb-0";

    const prevLi = document.createElement("li");
    prevLi.className = `page-item ${currentPage === 1 ? "disabled" : ""}`;
    prevLi.innerHTML = `<a class="page-link border rounded" href="#"><i class="fa-solid fa-arrow-left"></i></a>`;
    prevLi.onclick = (e) => { e.preventDefault(); if(currentPage > 1) { currentPage--; handleFilter(); } };
    ul.appendChild(prevLi);

    const pages = getPaginationPages(currentPage, totalPages);
    pages.forEach(p => {
        const li = document.createElement("li");
        if (p === "...") {
            li.className = "page-item disabled";
            li.innerHTML = `<a class="page-link border rounded" href="#">…</a>`;
        } else {
            li.className = `page-item ${p === currentPage ? "active" : ""}`;
            li.innerHTML = `<a class="page-link border rounded" href="#">${p}</a>`;
            li.onclick = (e) => { e.preventDefault(); currentPage = p; handleFilter(); };
        }
        ul.appendChild(li);
    });

    const nextLi = document.createElement("li");
    nextLi.className = `page-item ${currentPage === totalPages ? "disabled" : ""}`;
    nextLi.innerHTML = `<a class="page-link border rounded" href="#"><i class="fa-solid fa-arrow-right"></i></a>`;
    nextLi.onclick = (e) => { e.preventDefault(); if(currentPage < totalPages) { currentPage++; handleFilter(); } };
    ul.appendChild(nextLi);

    paginationEl.appendChild(ul);
}

function getPaginationPages(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [];
    if (current <= 4) pages.push(1, 2, 3, 4, 5, "...", total);
    else if (current >= total - 3) pages.push(1, "...", total - 4, total - 3, total - 2, total - 1, total);
    else pages.push(1, "...", current - 1, current, current + 1, "...", total);
    return pages;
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
    const currentTableIds = Array.from(checkboxes).map(cb => parseInt(cb.getAttribute("data-id")));

    lessons.forEach(lesson => {
        if (currentTableIds.includes(lesson.id)) {
            lesson.status = newStatus;
        }
    });

    localStorage.setItem('lessons', JSON.stringify(lessons));
    handleFilter(); 
    showToast(this.checked ? "Đã hoàn thành các bài trên trang này" : "Đã bỏ chọn tất cả");
});

document.getElementById("btnSaveLesson").addEventListener("click", () => {
    const name = document.getElementById("lessonName").value.trim();
    const sub = document.getElementById("lessonSubjectSelect").value;
    const dur = document.getElementById("lessonDuration").value;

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
        currentPage = 1; 
    }
    localStorage.setItem('lessons', JSON.stringify(lessons));
    handleFilter();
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
    handleFilter();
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

document.getElementById("searchLesson").addEventListener("input", () => { currentPage = 1; handleFilter(); });
document.getElementById("filterSubject").addEventListener("change", () => { currentPage = 1; handleFilter(); });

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
            ? a.name.localeCompare(b.name, undefined, {numeric: true})
            : b.name.localeCompare(a.name, undefined, {numeric: true});
    });
    const icon = document.getElementById("iconSortName");
    if(icon) icon.className = nameOrder === 'asc' ? "fa-solid fa-arrow-down" : "fa-solid fa-arrow-up";
    nameOrder = (nameOrder === 'asc') ? 'desc' : 'asc';
    currentPage = 1;
    handleFilter();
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
    currentPage = 1;
    handleFilter();
}

document.getElementById("sortLessonName")?.addEventListener("click", sortByName);
document.getElementById("sortLessonDuration")?.addEventListener("click", sortByDuration);

setupUserInfo();
renderSubjectOptions();
handleFilter();