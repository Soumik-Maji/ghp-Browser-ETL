const projects = [
  "./projects/setup-check.js",
  "./projects/monitoring.js",
  "./projects/query-monitoring.js",
  "./projects/slatimeends.js",
  "./projects/AnF-mail-repot.js"
];

const projectNames = projects.filter(item => item.startsWith("./projects/") && item.endsWith(".js"))
  .reduce((a, item) => {
    const pn = item.split("/").at(-1).split(".")[0];
    return { ...a, [pn]: item };
  }, {});

const projectList = document.getElementById("project-list");
Object.keys(projectNames).forEach(item => {
  const li = document.createElement("li");
  const link = document.createElement("a");

  link.textContent = item;
  link.href = `#${item}`;

  li.appendChild(link);
  projectList.appendChild(li);
});

async function loadProject() {
  const selectedProject = decodeURIComponent(window.location.hash.slice(1));

  if (projectNames[selectedProject]) {
    try {
      const { main } = await import(projectNames[selectedProject]);
      await main();
    } catch (e) {
      document.body.innerHTML = "Project file not found<br/>" + e.stack.replace(/\n/g, "<br>");
    }
  }
}

window.addEventListener("popstate", () => {
  document.body.innerHTML = "<h3>Nothing to show in this project. May be check in console.</h3>";
  if (window.location.hash === "")
    window.location.reload();
})

window.addEventListener("hashchange", loadProject);
loadProject();
