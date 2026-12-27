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
        const response = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.error);
        }

        message.textContent = "Website hosted successfully!";

        document.getElementById("websiteFile").value = "";

        loadWebsites();

    } catch (error) {
        message.textContent = error.message;
    }
}

async function loadWebsites() {
    const list = document.getElementById("websiteList");

    try {
        const response = await fetch("/api/sites");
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

            const link = document.createElement("a");
            link.href = site.url;
            link.target = "_blank";
            link.textContent = "View Website";

            const copy = document.createElement("button");
            copy.textContent = "Copy URL";

            copy.onclick = async () => {
                await navigator.clipboard.writeText(
                    new URL(site.url, location.origin).href
                );
                copy.textContent = "Copied!";
            };

            const remove = document.createElement("button");
            remove.textContent = "Delete";

            remove.onclick = () => deleteWebsite(site.id);

            card.append(title, link, copy, remove);
            list.appendChild(card);
        });

    } catch {
        list.textContent = "Unable to load websites.";
    }
}

async function deleteWebsite(id) {
    if (!confirm("Delete this website?")) return;

    const response = await fetch("/api/sites/" + encodeURIComponent(id), {
        method: "DELETE"
    });

    if (!response.ok) {
        alert("Unable to delete website.");
        return;
    }

    loadWebsites();
}

loadWebsites();