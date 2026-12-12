
// ==========================================
// 1. SELECT HTML ELEMENTS
// ==========================================

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const profileContainer = document.getElementById("profileContainer");
const profileDetails = document.getElementById("profileDetails");

const repoSection = document.getElementById("repoSection");
const repoContainer = document.getElementById("repoContainer");
const repoControls = document.getElementById("repoControls");

const loading = document.getElementById("loading");
const errorMessage = document.getElementById("errorMessage");


// ==========================================
// 2. GLOBAL VARIABLES
// ==========================================

let allRepositories = [];


// ==========================================
// 3. SEARCH BUTTON EVENT
// ==========================================

searchBtn.addEventListener("click", searchUser);

searchInput.addEventListener("keydown", function(event) {
    if (event.key === "Enter") {
        searchUser();
    }
});


// ==========================================
// 4. SEARCH USER FUNCTION
// ==========================================

async function searchUser() {

    const username = searchInput.value.trim();

    if (username === "") {
        showError("Please enter a GitHub username");
        return;
    }

    // Reset previous results
    hideError();

    profileContainer.hidden = true;
    repoSection.hidden = true;

    loading.hidden = false;
    searchBtn.disabled = true;

    try {

        // Fetch profile information
        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`
        );

        if (!response.ok) {
            if (response.status === 404) {
                throw new Error("GitHub user not found");
            }

            if (response.status === 403 || response.status === 429) {
                throw new Error("GitHub API rate limit exceeded. Try again later.");
            }

            throw new Error("Something went wrong");
        }

        const userData = await response.json();

        // Display profile
        displayProfile(userData);

        // Fetch repositories
        await fetchRepositories(username);

        // Save search history
        saveSearch(username);

    } catch (error) {

        showError(error.message);

    } finally {

        loading.hidden = true;
        searchBtn.disabled = false;

    }
}


// ==========================================
// 5. DISPLAY PROFILE FUNCTION
// ==========================================

function displayProfile(user) {

    profileDetails.innerHTML = `
        <img
            src="${user.avatar_url}"
            alt="${user.login}"
            class="profile-avatar"
        >

        <div class="profile-info">

            <h2>${user.name || user.login}</h2>

            <p>@${user.login}</p>

            <p>${user.bio || "No bio available"}</p>

            <p>${user.location || "Location not available"}</p>

            <p>${user.company || "Company not available"}</p>

            <p>
                <a href="${user.html_url}" target="_blank" rel="noopener noreferrer">
                    View GitHub Profile
                </a>
            </p>

            <div class="profile-stats">

                <span>Repositories: ${user.public_repos}</span>

                <span>Followers: ${user.followers}</span>

                <span>Following: ${user.following}</span>

            </div>

        </div>
    `;

    profileContainer.hidden = false;
}


// ==========================================
// 6. FETCH REPOSITORIES FUNCTION
// ==========================================

async function fetchRepositories(username) {

    const response = await fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`
    );

    if (!response.ok) {
        throw new Error("Unable to fetch repositories");
    }

    allRepositories = await response.json();

    displayRepositories(allRepositories);

    repoSection.hidden = false;

    createRepoControls();

}


// ==========================================
// 7. DISPLAY REPOSITORIES FUNCTION
// ==========================================

function displayRepositories(repositories) {

    repoContainer.innerHTML = "";

    if (repositories.length === 0) {

        repoContainer.textContent = "No repositories found";

        return;
    }

    repositories.forEach(function(repo) {

        const repoCard = document.createElement("div");

        repoCard.className = "repo-card";

        const repoName = document.createElement("a");
        repoName.href = repo.html_url;
        repoName.target = "_blank";
        repoName.rel = "noopener noreferrer";
        repoName.textContent = repo.name;

        const description = document.createElement("p");
        description.textContent = repo.description || "No description available";

        const language = document.createElement("p");
        language.textContent = `Language: ${repo.language || "Not specified"}`;

        const stars = document.createElement("p");
        stars.textContent = `⭐ Stars: ${repo.stargazers_count}`;

        const forks = document.createElement("p");
        forks.textContent = `Forks: ${repo.forks_count}`;

        const updated = document.createElement("p");
        updated.textContent = `Updated: ${new Date(repo.updated_at).toLocaleDateString()}`;

        repoCard.append(
            repoName,
            description,
            language,
            stars,
            forks,
            updated
        );

        repoContainer.appendChild(repoCard);

    });

}


// ==========================================
// 8. CREATE REPOSITORY CONTROLS
// ==========================================

function createRepoControls() {

    repoControls.innerHTML = `
        <input
            type="text"
            id="repoSearch"
            placeholder="Search repositories..."
        >

        <select id="repoSort">
            <option value="updated">Recently Updated</option>
            <option value="stars">Most Stars</option>
            <option value="name">Name A-Z</option>
        </select>

        <select id="languageFilter">
            <option value="all">All Languages</option>
        </select>
    `;

    const languages = [
        ...new Set(
            allRepositories
                .map(repo => repo.language)
                .filter(Boolean)
        )
    ].sort();

    const languageFilter = document.getElementById("languageFilter");

    languages.forEach(function(language) {

        const option = document.createElement("option");

        option.value = language;
        option.textContent = language;

        languageFilter.appendChild(option);

    });

    document.getElementById("repoSearch").addEventListener("input", filterRepositories);

    document.getElementById("repoSort").addEventListener("change", filterRepositories);

    languageFilter.addEventListener("change", filterRepositories);

}


// ==========================================
// 9. FILTER AND SORT REPOSITORIES
// ==========================================

function filterRepositories() {

    const searchValue = document.getElementById("repoSearch").value.toLowerCase();

    const sortValue = document.getElementById("repoSort").value;

    const languageValue = document.getElementById("languageFilter").value;

    let filteredRepos = allRepositories.filter(function(repo) {

        const matchesName = repo.name.toLowerCase().includes(searchValue);

        const matchesLanguage =
            languageValue === "all" || repo.language === languageValue;

        return matchesName && matchesLanguage;

    });

    if (sortValue === "stars") {

        filteredRepos.sort((a, b) =>
            b.stargazers_count - a.stargazers_count
        );

    } else if (sortValue === "name") {

        filteredRepos.sort((a, b) =>
            a.name.localeCompare(b.name)
        );

    } else {

        filteredRepos.sort((a, b) =>
            new Date(b.updated_at) - new Date(a.updated_at)
        );

    }

    displayRepositories(filteredRepos);

}


// ==========================================
// 10. ERROR HANDLING
// ==========================================

function showError(message) {

    errorMessage.textContent = message;

    errorMessage.hidden = false;

}

function hideError() {

    errorMessage.textContent = "";

    errorMessage.hidden = true;

}


// ==========================================
// 11. SAVE SEARCH HISTORY
// ==========================================

function saveSearch(username) {

    let history = JSON.parse(
        localStorage.getItem("githubSearchHistory")
    ) || [];

    history = history.filter(
        user => user.toLowerCase() !== username.toLowerCase()
    );

    history.unshift(username);

    history = history.slice(0, 5);

    localStorage.setItem(
        "githubSearchHistory",
        JSON.stringify(history)
    );

}


// ==========================================
// 12. INITIAL APPLICATION STATE
// ==========================================

loading.hidden = true;
errorMessage.hidden = true;
profileContainer.hidden = true;
repoSection.hidden = true;
