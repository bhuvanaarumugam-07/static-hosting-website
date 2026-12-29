const API = "https://static-hosting-backend.onrender.com";

async function uploadWebsite() {
    const file = document.getElementById("websiteFile").files[0];
    const message = document.getElementById("message");

    if (!file) {
        message.textContent = "Please select a ZIP file";
        return;
    }

    const formData = new FormData();
    formData.append("website", file);

    message.textContent = "Uploading...";

    try {
        const response = await fetch(`${API}/api/upload`, {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error || "Upload failed");
        }

        message.textContent = "Website hosted successfully!";

        document.getElementById("websiteFile").value = "";

        loadWebsites();

    } catch (error) {
        message.textContent = "Error: " + error.message;
    }
}

async function loadWebsites() {
    const list = document.getElementById("websiteList");

    try {
        const response = await fetch(`${API}/api/sites`);

        if (!response.ok) {
            throw new Error("Unable to fetch websites");
        }

        const websites = await response.json();

        list.innerHTML = "";

        if (!websites.length) {
            list.textContent = "No websites hosted yet.";
            return;
        }

        websites.forEach(site => {
            const card = document.createElement("div");
            card.className = "site";

            const title = document.createElement("h3");
            title.textContent = site.name;

            const websiteURL = `${API}${site.url}`;

            const link = document.createElement("a");
            link.href = websiteURL;
            link.target = "_blank";
            link.textContent = "View Website";

            const copy = document.createElement("button");
            copy.textContent = "Copy URL";

            copy.onclick = async () => {
                await navigator.clipboard.writeText(websiteURL);
                copy.textContent = "Copied!";
            };

            const remove = document.createElement("button");
            remove.textContent = "Delete";

            remove.onclick = () => deleteWebsite(site.id);

            card.append(title, link, copy, remove);
            list.appendChild(card);
        });

    } catch (error) {
        list.textContent = "Unable to load websites: " + error.message;
    }
}

async function deleteWebsite(id) {
    if (!confirm("Delete this website?")) return;

    try {
        const response = await fetch(
            `${API}/api/sites/${encodeURIComponent(id)}`,
            { method: "DELETE" }
        );

        if (!response.ok) {
            throw new Error("Unable to delete website");
        }

        loadWebsites();

    } catch (error) {
        alert(error.message);
    }
}

loadWebsites();
