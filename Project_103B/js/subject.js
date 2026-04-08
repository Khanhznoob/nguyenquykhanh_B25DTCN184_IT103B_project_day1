let subjects = JSON.parse(localStorage.getItem('subjects')) || [];
let editId = 0;
let isAscending = true;
let subjectIdToDelete = null;
let currentPage = 1;
const itemsPerPage = 5;

const subjectTableBody = document.getElementById("subject-table-body");
const subjectNameInput = document.getElementById("subjectName");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const addSubjectModalElement = document.getElementById("addSubjectModal");
const submitBtn = addSubjectModalElement?.querySelector(".btn-primary");
const modalTitle = document.getElementById("addSubjectModalLabel");

addSubjectModalElement.addEventListener('shown.bs.modal', function () {
    subjectNameInput.focus();
});

subjectNameInput.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
        e.preventDefault();
        submitBtn.click();
    }
});

function showInputError(message) {
    const errorElement = document.getElementById("subjectNameError");
    if (errorElement) {
        errorElement.innerText = message;
        errorElement.style.display = "block";
        subjectNameInput.classList.add("is-invalid");
    }
}

function clearInputError() {
    const errorElement = document.getElementById("subjectNameError");
    if (errorElement) {
        errorElement.innerText = "";
        errorElement.style.display = "none";
        subjectNameInput.classList.remove("is-invalid");
    }
}

subjectNameInput.addEventListener("input", clearInputError);

function showToast(m) {
    if (typeof Toastify !== 'undefined') {
        Toastify({ text: m, duration: 2000, gravity: "top", position: "right", backgroundColor: "#0d6efd" }).showToast();
    }
}

function getFilteredSubjects() {
    const keyword = searchInput.value.toLowerCase().trim();
    const statusValue = statusFilter.value;

    return subjects.filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(keyword);
        const matchesStatus = (statusValue === "all") || (s.status === statusValue);
        return matchesSearch && matchesStatus;
    });
}

function renderSubjects() {
    const filtered = getFilteredSubjects();
    const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));

    // Clamp currentPage
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const start = (currentPage - 1) * itemsPerPage;
    const pageData = filtered.slice(start, start + itemsPerPage);

    subjectTableBody.innerHTML = "";
    if (filtered.length === 0) {
        subjectTableBody.innerHTML = `<tr><td colspan="5" class="text-center" style="font-weight: bold; color: gray; padding: 20px;">Không tìm thấy môn học nào</td></tr>`;
    } else {
        pageData.forEach((subject) => {
            const row = document.createElement("tr");
            row.innerHTML = `
                <td class="ps-4">${subject.name}</td>
                <td>
                    <span class="${subject.status === 'active' ? 'status-active' : 'status-inactive'}">
                        ● ${subject.status === 'active' ? 'Đang hoạt động' : 'Ngừng hoạt động'}
                    </span>
                </td>
                <td class="text-center">
                    <button class="btn-action btn-delete" onclick="prepareDelete(${subject.id})">
                        <img src="../assets/icons/rubbish.svg" alt="delete">
                    </button>
                    <button class="btn-action btn-edit" onclick="startEditSubject(${subject.id})">
                        <img src="../assets/icons/pen.svg" alt="edit">
                    </button>
                </td>`;
            subjectTableBody.appendChild(row);
        });
    }

    renderPagination(totalPages, filtered.length);
}

function renderPagination(totalPages, totalItems) {
    const paginationEl = document.getElementById("paginationContainer");
    if (!paginationEl) return;

    paginationEl.innerHTML = "";

    if (totalItems === 0) return;

    // Info text
    const start = (currentPage - 1) * itemsPerPage + 1;
    const end = Math.min(currentPage * itemsPerPage, totalItems);
    const infoEl = document.getElementById("paginationInfo");
    const ul = document.createElement("ul");
    ul.className = "pagination justify-content-center border-0 gap-1 mb-0";

    // Prev button
    const prevLi = document.createElement("li");
    prevLi.className = `page-item ${currentPage === 1 ? "disabled" : ""}`;
    prevLi.innerHTML = `<a class="page-link border rounded" href="#" aria-label="Previous"><i class="fa-solid fa-arrow-left"></i></a>`;
    prevLi.addEventListener("click", function (e) {
        e.preventDefault();
        if (currentPage > 1) { currentPage--; renderSubjects(); }
    });
    ul.appendChild(prevLi);

    // Page numbers with ellipsis logic
    const pages = getPaginationPages(currentPage, totalPages);
    pages.forEach(p => {
        const li = document.createElement("li");
        if (p === "...") {
            li.className = "page-item disabled";
            li.innerHTML = `<a class="page-link border rounded" href="#">…</a>`;
        } else {
            li.className = `page-item ${p === currentPage ? "active" : ""}`;
            li.innerHTML = `<a class="page-link border rounded" href="#">${p}</a>`;
            li.addEventListener("click", function (e) {
                e.preventDefault();
                currentPage = p;
                renderSubjects();
            });
        }
        ul.appendChild(li);
    });

    const nextLi = document.createElement("li");
    nextLi.className = `page-item ${currentPage === totalPages ? "disabled" : ""}`;
    nextLi.innerHTML = `<a class="page-link border rounded" href="#" aria-label="Next"><i class="fa-solid fa-arrow-right"></i></a>`;
    nextLi.addEventListener("click", function (e) {
        e.preventDefault();
        if (currentPage < totalPages) { currentPage++; renderSubjects(); }
    });
    ul.appendChild(nextLi);

    paginationEl.appendChild(ul);
}

function getPaginationPages(current, total) {
    if (total <= 7) {
        return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = [];
    if (current <= 4) {
        pages.push(1, 2, 3, 4, 5, "...", total);
    } else if (current >= total - 3) {
        pages.push(1, "...", total - 4, total - 3, total - 2, total - 1, total);
    } else {
        pages.push(1, "...", current - 1, current, current + 1, "...", total);
    }
    return pages;
}

if (submitBtn) {
    submitBtn.addEventListener("click", function () {
        const name = subjectNameInput.value.trim();
        const status = document.querySelector('input[name="statusOptions"]:checked').value;

        clearInputError();

        if (!name) {
            showInputError("Vui lòng nhập tên môn học!");
            return;
        }

        const isDuplicate = subjects.some(s => {
            if (editId !== 0 && s.id === editId) return false;
            return s.name.toLowerCase().trim() === name.toLowerCase();
        });

        if (isDuplicate) {
            showInputError("Tên môn học này đã tồn tại!");
            return;
        }

        if (editId === 0) {
            subjects.unshift({ id: Date.now(), name: name, status: status });
            currentPage = 1; // Go to first page after adding
            showToast("Thêm môn học thành công");
        } else {
            const index = subjects.findIndex(s => s.id === editId);
            if (index !== -1) {
                subjects[index].name = name;
                subjects[index].status = status;
                showToast("Cập nhật môn học thành công");
            }
            editId = 0;
        }

        localStorage.setItem("subjects", JSON.stringify(subjects));
        renderSubjects();

        const modalInstance = bootstrap.Modal.getInstance(addSubjectModalElement);
        modalInstance.hide();

        subjectNameInput.value = "";
        document.getElementById("statusActive").checked = true;
        modalTitle.innerText = "Thêm mới môn học";
        submitBtn.innerText = "Thêm";
    });
}

function startEditSubject(id) {
    const s = subjects.find(item => item.id === id);
    if (s) {
        clearInputError();
        editId = id;
        subjectNameInput.value = s.name;
        document.querySelector(`input[name="statusOptions"][value="${s.status}"]`).checked = true;
        modalTitle.innerText = "Cập nhật môn học";
        submitBtn.innerText = "Lưu thay đổi";
        let modalEl = document.getElementById('addSubjectModal');
        let modal = bootstrap.Modal.getInstance(modalEl) || new bootstrap.Modal(modalEl);
        modal.show();
    }
}

function handleFilter() {
    currentPage = 1; // Reset to first page on filter change
    renderSubjects();
}

if (searchInput) {
    searchInput.addEventListener("input", handleFilter);
}

if (statusFilter) {
    statusFilter.addEventListener("change", handleFilter);
}

function prepareDelete(id) {
    subjectIdToDelete = id;
    const subject = subjects.find(s => s.id === id);
    if (subject) {
        document.getElementById("deleteSubjectName").innerText = subject.name;
        new bootstrap.Modal(document.getElementById('deleteSubjectModal')).show();
    }
}

document.getElementById("confirmDeleteBtn")?.addEventListener("click", function () {
    if (subjectIdToDelete !== null) {
        subjects = subjects.filter(s => s.id !== subjectIdToDelete);
        localStorage.setItem("subjects", JSON.stringify(subjects));

        // If current page is now empty, go back one page
        const filtered = getFilteredSubjects();
        const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
        if (currentPage > totalPages) currentPage = totalPages;

        renderSubjects();
        showToast("Xóa môn học thành công");
        bootstrap.Modal.getInstance(document.getElementById('deleteSubjectModal')).hide();
        subjectIdToDelete = null;
    }
});

function setupUserInfo() {
    const user = JSON.parse(localStorage.getItem('currentUser')) || JSON.parse(sessionStorage.getItem('currentUser'));
    if (user && user.email) {
        const emailElement = document.getElementById("userEmailDisplay");
        if (emailElement) {
            emailElement.innerText = user.email;
        }
    }
}

function sortSubjects() {
    subjects.sort((a, b) => {
        const nameA = a.name.toLowerCase();
        const nameB = b.name.toLowerCase();
        if (isAscending) {
            return nameA.localeCompare(nameB);
        } else {
            return nameB.localeCompare(nameA);
        }
    });

    isAscending = !isAscending;

    const sortIcon = document.getElementById("sortIcon");
    if (sortIcon) {
        sortIcon.className = isAscending ? "fa-solid fa-arrow-up" : "fa-solid fa-arrow-down";
    }

    currentPage = 1;
    renderSubjects();
}

document.getElementById("sortSubjectName")?.addEventListener("click", sortSubjects);

setupUserInfo();
renderSubjects();

document.getElementById("confirmLogoutBtn")?.addEventListener("click", function () {
    sessionStorage.removeItem("currentUser");
    window.location.replace("./login.html");
});