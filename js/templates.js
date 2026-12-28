'use strict';

const TEMPLATES = [
  {
    name: 'Classic Editorial',
    category: 'Minimalist',
    tag: 'Featured',
    type: 'image',
    value: 'gambar/bg-fotostrip.jpg',
    description: 'Clean editorial frame crafted to highlight natural moments.',
  },
  {
    name: 'Warm Nostalgia',
    category: 'Vintage',
    tag: 'Popular',
    type: 'image',
    value: 'gambar/bg-fotostrip2.jpg',
    description: 'Soft vintage tone ideal for couple sessions and cozy keepsakes.',
  },
  {
    name: 'Retro Film Strip',
    category: 'Retro',
    tag: 'New',
    type: 'image',
    value: 'gambar/bg-fotostrip3.jpg',
    description: 'Playful retro border inspired by classic arcade photobooths.',
  },
  {
    name: 'Sweet Couple Frame',
    category: 'Couple',
    tag: 'Popular',
    type: 'image',
    value: 'gambar/bg-fotostrip4.jpg',
    description: 'Gentle backdrop made for two-person Posevia sessions.',
  },
  {
    name: 'Weekend Friends',
    category: 'Friends',
    tag: 'Featured',
    type: 'image',
    value: 'gambar/bg-fotostrip5.jpg',
    description: 'Expressive textured strip for fun group memories.',
  },
  {
    name: 'Analog Contact Sheet',
    category: 'Film Camera',
    tag: 'New',
    type: 'image',
    value: 'gambar/bg-fotostrip6.jpg',
    description: 'Film camera inspired aesthetic with timeless framing.',
  },
  {
    name: 'Ice White Minimal',
    category: 'Classic Photostrip',
    tag: 'Classic',
    type: 'color',
    value: '#FFFFFF',
    description: 'Pure white gallery strip for crisp, modern prints.',
  },
  {
    name: 'Deep Navy Signature',
    category: 'Minimalist',
    tag: 'Featured',
    type: 'color',
    value: '#0B1F4B',
    description: 'Posevia signature navy frame with bold contrast.',
  },
  {
    name: 'Midnight Charcoal',
    category: 'Film Camera',
    tag: 'Classic',
    type: 'color',
    value: '#1e1e24',
    description: 'Dark monochrome border tailored for dramatic portraits.',
  },
];

const gridEl = document.getElementById('templateGrid');
const searchInput = document.getElementById('templateSearch');
const chips = document.querySelectorAll('.filter-chip');

let activeCategory = 'All';
let searchQuery = '';

function renderTemplates() {
  const q = searchQuery.trim().toLowerCase();
  const filtered = TEMPLATES.filter((tpl) => {
    const matchCategory = activeCategory === 'All' || tpl.category === activeCategory;
    const matchSearch =
      !q ||
      tpl.name.toLowerCase().includes(q) ||
      tpl.category.toLowerCase().includes(q) ||
      tpl.description.toLowerCase().includes(q);
    return matchCategory && matchSearch;
  });

  if (filtered.length === 0) {
    gridEl.innerHTML = '<div class="empty-state"><h3>No templates found</h3><p>Try another category or search keyword.</p></div>';
    return;
  }

  gridEl.innerHTML = filtered
    .map((tpl) => {
      const thumbStyle =
        tpl.type === 'image'
          ? `background-image: url('${tpl.value}');`
          : `background-color: ${tpl.value};`;
      const queryParam = tpl.type === 'image'
        ? `template=${encodeURIComponent(tpl.value)}`
        : `color=${encodeURIComponent(tpl.value)}`;

      return `
        <article class="template-card">
          <div class="template-thumb" style="${thumbStyle}">
            <span class="badge">${tpl.tag}</span>
          </div>
          <div class="template-body">
            <div class="template-meta">
              <h3>${tpl.name}</h3>
              <span class="badge">${tpl.category}</span>
            </div>
            <p>${tpl.description}</p>
            <a href="photobooth.html?${queryParam}" class="btn btn-outline">Use Template</a>
          </div>
        </article>
      `;
    })
    .join('');
}

chips.forEach((chip) => {
  chip.addEventListener('click', () => {
    chips.forEach((c) => c.classList.remove('active'));
    chip.classList.add('active');
    activeCategory = chip.getAttribute('data-category');
    renderTemplates();
  });
});

searchInput.addEventListener('input', (e) => {
  searchQuery = e.target.value;
  renderTemplates();
});

renderTemplates();
