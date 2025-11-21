// --- 1. CẤU HÌNH CHUNG ---

// Tạo Axios Instance để tái sử dụng cấu hình
const api = axios.create({
    baseURL: "https://jsonplaceholder.typicode.com",
    timeout: 10000, // Chờ tối đa 10 giây
    headers: { "Content-Type": "application/json" }
});

// Biến lưu trạng thái ứng dụng
let users = [];          // Dữ liệu gốc từ server
let filteredUsers = [];  // Dữ liệu sau khi tìm kiếm
let currentPage = 1;
const itemsPerPage = 5;  // Số user mỗi trang

// --- 2. AXIOS INTERCEPTORS (Xử lý tự động) ---

// Khi gửi request -> Hiện Loading
api.interceptors.request.use(config => {
    document.getElementById("loadingOverlay").classList.remove("hidden");
    return config;
}, error => Promise.reject(error));

// Khi nhận response -> Ẩn Loading
api.interceptors.response.use(
    response => {
        document.getElementById("loadingOverlay").classList.add("hidden");
        return response;
    },
    error => {
        document.getElementById("loadingOverlay").classList.add("hidden");
        let msg = error.response ? `Lỗi Server: ${error.response.status}` : "Lỗi mạng!";
        alert(msg);
        return Promise.reject(error);
    }
);

// --- 3. CÁC CHỨC NĂNG CHÍNH (CRUD) ---

// [READ] Tải danh sách user
async function fetchUsers() {
    try {
        const response = await api.get("/users");
        users = response.data;
        filteredUsers = users; // Ban đầu danh sách lọc = danh sách gốc
        renderTable();
    } catch (error) { 
        console.error(error); 
    }
}

// [CREATE & UPDATE] Lưu dữ liệu (Thêm hoặc Sửa)
async function handleSave() {
    const id = document.getElementById("userId").value;
    const userData = {
        name: document.getElementById("name").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value
    };

    if (!userData.name || !userData.email) {
        alert("Vui lòng điền tên và email!");
        return;
    }

    try {
        if (id) {
            // --- SỬA (PUT) ---
            await api.put(`/users/${id}`, userData);
            // Cập nhật UI giả lập (vì API fake không lưu thật)
            users = users.map(u => u.id == id ? { ...u, ...userData } : u);
            alert("Đã cập nhật thành công!");
        } else {
            // --- THÊM (POST) ---
            await api.post("/users", userData);
            // Tạo ID giả để hiện lên bảng
            const newUser = { ...userData, id: Date.now() }; 
            users.unshift(newUser); 
            alert("Đã thêm mới thành công!");
        }
        
        resetForm();
        handleSearch(); // Render lại bảng
    } catch (error) { /* Lỗi đã xử lý ở interceptor */ }
}

// [DELETE] Xóa user
async function deleteUser(id) {
    if (!confirm("Bạn chắc chắn muốn xóa?")) return;

    try {
        await api.delete(`/users/${id}`);
        // Cập nhật UI giả lập
        users = users.filter(u => u.id !== id);
        alert("Đã xóa thành công!");
        handleSearch(); 
    } catch (error) { /* Lỗi đã xử lý ở interceptor */ }
}

// --- 4. HÀM HỖ TRỢ GIAO DIỆN ---

// Tìm kiếm
function handleSearch() {
    const keyword = document.getElementById("searchInput").value.toLowerCase();
    filteredUsers = users.filter(u => u.name.toLowerCase().includes(keyword));
    currentPage = 1; // Reset về trang 1
    renderTable();
}

// Đưa dữ liệu lên form để sửa
function editUser(id) {
    const user = users.find(u => u.id == id);
    if (user) {
        document.getElementById("userId").value = user.id;
        document.getElementById("name").value = user.name;
        document.getElementById("email").value = user.email;
        document.getElementById("phone").value = user.phone;
        
        document.getElementById("formTitle").innerText = "Edit User (ID: " + id + ")";
        document.querySelector(".btn-primary").innerText = "Update";
    }
}

// Xóa trắng form
function resetForm() {
    document.getElementById("userForm").reset();
    document.getElementById("userId").value = "";
    document.getElementById("formTitle").innerText = "Add New User";
    document.querySelector(".btn-primary").innerText = "Save User";
}

// Hiển thị bảng và Phân trang
function renderTable() {
    const tableBody = document.getElementById("tableBody");
    tableBody.innerHTML = "";

    // Logic phân trang
    const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
    if (currentPage > totalPages && totalPages > 0) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;

    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    const paginatedData = filteredUsers.slice(start, end);

    // Render HTML
    if (paginatedData.length === 0) {
        tableBody.innerHTML = `<tr><td colspan="5" style="text-align:center">Không tìm thấy dữ liệu</td></tr>`;
    } else {
        paginatedData.forEach(user => {
            const row = `
                <tr>
                    <td>${user.id}</td>
                    <td><strong>${user.name}</strong></td>
                    <td>${user.email}</td>
                    <td>${user.phone}</td>
                    <td style="text-align: center;">
                        <button class="btn btn-warning btn-sm" onclick="editUser(${user.id})">Sửa</button>
                        <button class="btn btn-danger btn-sm" onclick="deleteUser(${user.id})">Xóa</button>
                    </td>
                </tr>
            `;
            tableBody.innerHTML += row;
        });
    }
    document.getElementById("pageInfo").innerText = `Page ${currentPage} / ${totalPages || 1}`;
}

// Chuyển trang
function changePage(dir) {
    currentPage += dir;
    renderTable();
}

// --- 5. KHỞI CHẠY ---
fetchUsers();