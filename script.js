const API = "https://static-hosting-backend.onrender.com";

async function uploadWebsite() {
    const fileInput = document.getElementById("websiteFile");
    const message = document.getElementById("message");
    const button = document.getElementById("uploadButton");

    const file = fileInput.files[0];

    if (!file) {
        message.textContent = "Please select a ZIP file.";
        return;
    }

    if (!file.name.toLowerCase().endsWith(".zip")) {
        message.textContent = "Only ZIP files are allowed.";
        return;
    }

    const formData = new FormData();
    formData.append("website", file);

    button.disabled = true;
    button.textContent = "Uploading...";
    message.textContent = "Please wait...";

    try {
        const response = await fetch(`${API}/api/upload`, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Upload failed");
        }

        message.textContent =
            "Website hosted successfully: " + result.site.url;

        fileInput.value = "";

        await loadSites();

    } catch (error) {
        console.error("Upload error:", error);
        message.textContent = "Error: " + error.message;

    } finally {
        button.disabled = false;
        button.textContent = "Upload Website";
    }
}

async function loadSites() {
    const list = document.getElementById("sitesList");

    list.textContent = "Loading websites...";

    try {
        const response = await fetch(`${API}/api/sites`);

        const sites = await response.json();

        if (!response.ok) {
            throw new Error("Unable to load websites");
        }

        list.replaceChildren();

        if (!Array.isArray(sites) || sites.length === 0) {
            list.textContent = "No websites hosted yet.";
            return;
        }

        sites.forEach(site => {
            const card = document.createElement("div");
            card.className = "site-card";

            const heading = document.createElement("h3");
            heading.textContent = site.name;

            const link = document.createElement("a");
            link.href = site.url;
            link.textContent = "View Website";
            link.target = "_blank";
            link.rel = "noopener noreferrer";

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-button";
            deleteButton.textContent = "Delete Website";

            deleteButton.addEventListener("click", () => {
                deleteSite(site.id);
            });

            card.appendChild(heading);
            card.appendChild(link);
            card.appendChild(deleteButton);

            list.appendChild(card);
        });

    } catch (error) {
        console.error("Load error:", error);
        list.textContent = "Unable to load websites: " + error.message;
    }
}

async function deleteSite(id) {
    if (!confirm("Are you sure you want to delete this website?")) {
        return;
    }

    try {
        const response = await fetch(`${API}/api/sites/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Delete failed");
        }

        alert("Website deleted successfully.");

        await loadSites();

    } catch (error) {
        console.error("Delete error:", error);
        alert("Error: " + error.message);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadSites();
});