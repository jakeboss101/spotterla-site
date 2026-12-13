// Close the menu when tapping anywhere outside it.
document.addEventListener("click", (e) => {
    for (const m of document.querySelectorAll(".nav-menu[open]")) if (!m.contains(e.target)) m.open = false;
});
