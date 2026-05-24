const API_URL = "http://127.0.0.1:8000/laptops";
let currentView = "active"; 

async function fetchLaptops() {
    try {
        let url = API_URL; 

        if (currentView === "trash") {
            url = `${API_URL}/trash`;

            const response = await fetch(url);
            const laptops = await response.json();

            const grid = document.getElementById("inventory-grid");
            grid.innerHTML = "";

            laptops.forEach(laptop => {
                const card = document.createElement("div");

                card.className = "card";
                card.innerHTML = `
                <div style="border-radius: 20px; border: 2px solid #d6d6d6; padding: 12px;">
                    <h3>${laptop.brand}</h3>
                    <p><strong>Model:</strong> ${laptop.model}</p>
                    <p class="price">₱${laptop.price.toLocaleString()}</p>
                    <button style="background-color: #46cf34; margin-top: 10px;" onclick="restoreLaptop(event, ${laptop.id})">Restore</button>
                    <button style="background-color: #e74c3c; margin-top: 10px;" onclick="permanentDeleteLaptop(event, ${laptop.id})">Permanently Delete</button>
                </div>`;
                grid.appendChild(card);
            }
            )
        } else {
            url = API_URL;
            const response = await fetch(url);
            const laptops = await response.json();

            const grid = document.getElementById("inventory-grid");
            grid.innerHTML = "";

            laptops.forEach(laptop => {
                const card = document.createElement("div");

                card.className = "card";
                card.innerHTML = `
                <div style="border-radius: 20px; border: 2px solid #d6d6d6; padding: 12px;">
                    <h3>${laptop.brand}</h3>
                    <p><strong>Model:</strong> ${laptop.model}</p>
                    <p class="price">₱${laptop.price.toLocaleString()}</p>
                    <button style="background-color: #e74c3c; margin-top: 10px;" onclick="deleteLaptop(event, ${laptop.id})">Delete</button>
                </div>`;
                grid.appendChild(card);
            }
            )
        }
    } catch (error) {
        console.error("Error fetching data:", error);
    }
}

// ADD
async function addLaptop(event) {
    if (event) { 
        event.preventDefault();
        event.stopPropagation();
    }
    const brand = document.getElementById("brand").value;
    const model = document.getElementById("model").value;
    const price = document.getElementById("price").value;
    if (!brand || !model || !price) {
        alert("Please fill out all fields!");
        return;
    }

    const newLaptop = { brand, model, price: parseInt(price) };

    try {
        const response = await fetch(`${API_URL}/add`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(newLaptop)
        });
        if (!response.ok) {
            const errorData = await response.json();
            const errorMessage = errorData.detail || "Something went wrong!";
            alert(`⚠️ Error: ${errorMessage}`);
            return;
        }

        document.getElementById("brand").value = "";
        document.getElementById("model").value = "";
        document.getElementById("price").value = "";

        showToast(`Successfully added ${newLaptop.brand}!`, "success");
        fetchLaptops();
        updateDashboard()
    } catch(error){
        console.error("Network Error:", error);
        alert("Could not connect to the backend server.");
    } 
}

// DELETE
async function deleteLaptop(event, id) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (confirm("Are you sure you want to delete this laptop?")) {
        await fetch(`${API_URL}/delete/${id}`, { method: "DELETE" });
        showToast("Inventory status updated successfully.", "info");
        fetchLaptops(); 
        updateDashboard()
    }
}

// SEARCH
async function searchLaptops() {
    const query = document.getElementById("search-input").value;
    if (query.trim() === "") {
        fetchLaptops();
        return;
    }
    try {
        const response = await fetch(`${API_URL}/search?query=${encodeURIComponent(query)}`);
        const filteredLaptops = await response.json();

        const grid = document.getElementById("inventory-grid");
        grid.innerHTML = "";

        filteredLaptops.forEach(laptop => {
            const card = document.createElement("div");

            card.className = "card";
            card.innerHTML = `
                <h3>${laptop.brand}</h3>
                <p><strong>Model:</strong> ${laptop.model}</p>
                <p class="price">₱${laptop.price.toLocaleString()}</p>
                <button type="button" style="background-color: #e74c3c; margin-top: 10px;" onclick="deleteLaptop(event, ${laptop.id})">Delete</button>`;
            grid.appendChild(card);
        });
    }
    catch (error) { console.error("Error searching data:", error); }
}

function switchView(viewName) {
    currentView = viewName;
    
    const viewTrashBtn = document.getElementById("btn-view-trash");
    const viewActiveBtn = document.getElementById("btn-view-active");

    if (currentView === "trash") {
        viewTrashBtn.style.display = "none";
        viewActiveBtn.style.display = "inline-block";
    } else {
        viewTrashBtn.style.display = "inline-block";
        viewActiveBtn.style.display = "none";
    }
    fetchLaptops();
}

async function permanentDeleteLaptop(event, id) {
    if (event) {
        event.preventDefault();
        event.stopPropagation();
    }
    if (confirm("Are you sure you want to permanently delete this laptop?")) {
        try { await fetch(`${API_URL}/permanent-delete/${id}`, { method: "DELETE" });
        showToast("Item permanently wiped from database.", "error");
        fetchLaptops();
        updateDashboard();
        } catch {
            console.error("Error permanently deleting laptop:", error);
            showToast("Wipe operation failed.", "error");
        }
    }
}

async function updateDashboard() {
    try {
        const response = await fetch(`${API_URL}/dashboard`)
        const stats = await response.json()

        document.getElementById("stat-products").innerText = stats.total_products;
        document.getElementById("stat-price").innerText = `₱${stats.total_price}`;
        document.getElementById("stat-trash").innerText = stats.items_in_trash;
    }
    catch (error) {
        console.error("Error fetching the dashboard:", error)
    }
}

function showToast(message, type = "success") {
    const container = document.getElementById("toast-container");
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;
    toast.innerText = message;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.transition = "opacity 0.3s ease, transform 0.3s ease";
        toast.style.opacity = "0";
        toast.style.transform = "scale(0.9)";
        
        setTimeout(() => {
            toast.remove();
        }, 300);
    }, 3000); 
}
window.onload = function() { 
    updateDashboard();
    fetchLaptops();
};
