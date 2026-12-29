# Frontend

The browser interface connects the Library and the Silicon Laboratory through a shared visualization system.

## Contents

| Name | Scope |
| --- | --- |
| [Library](library/) | Category navigation, search, knowledge entries, ontologies, and standards |
| [Laboratory](laboratory/) | Component comparison and graph composition |
| [Components](components/) | Section navigation, artwork, search, selection, and icons |
| [Screenshots](screenshots/) | Homepages shown in the project README |
| [Visualization](visualization/) | Function plots, sample motion, output distributions, and the ordered color palette |

## Navigation

Open `/library` to browse knowledge entries, ontologies, and standards. Press `Ctrl+K` to search by name, abbreviation, ontology identifier, standard number, alias, or keyword. Use **Copy link** on an entry or reference page to save its address. A local address works only while the service is running on that computer.

Follow an underlined term to open its Library entry. Expand **Referenced by** to see which entries mention it. This section appears only when at least one entry links to the current one.

Open `/laboratory` to choose a workspace. The arrow beside Library or Laboratory in the header opens its section menu.

At `/laboratory/silicon`, choose **Compare** or **Build**. **Open in Laboratory** brings the current Library component to this same screen. Both tools offer **Load example** when the workspace is empty. **Evaluate** is reserved for future use.

## Visualization

For functions defined on the real line, the Library, Compare, and Build share a sampling rule. The display window is symmetric around zero. Its radius grows with the workspace width and includes every declared breakpoint. The grid uses roughly one sample per horizontal pixel of the full-width plot, retains zero and the breakpoints, and respects the service limit. These display settings do not restrict the operator's input domain.

Library and comparison plots use white axes on black, with the formula below each plot. Comparison plots share the grid, vertical scale, playback clock, and random seed. The gray input reference shows the identity function. Up to 20 components take distinct colors in selection order, alternating warm and cool tones.

The animation draws as many points as there are grid values. Each point starts at the grid value nearest the mean of two independent uniform draws over the display window. More points start near the center. The bars show output frequencies on a shared square-root scale. Resampling changes the moving points while keeping the curve fixed.

Playback targets 60 frames per second on a 60 Hz display. The counter reports the browser's animation frame rate. Motion starts paused when the system requests reduced motion.

In **Build**, drag a Library item into the chain or select it to append a node. Move the input slider and expand **Inspect** to see the values entering and leaving each node.

## Development

After [local setup](../README.md#run-locally), keep the backend running on port 8000. In a second terminal, run `npm --prefix frontend run dev` from the project root. The development server forwards requests under `/api` to the backend.

The homepage, header menu, and category tree share `libraryGroups` in [Sections.tsx](components/Sections.tsx). Add a new area to its group using the directory name under `library/`.

When either homepage changes, refresh both images in the same commit. With the local service running, run `npm --prefix frontend run screenshots` from the project root. This command rebuilds the frontend and uses an installed copy of Microsoft Edge on Windows or Google Chrome on other platforms.
