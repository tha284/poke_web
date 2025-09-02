const POKEAPI_URL = 'https://pokeapi.co/api/v2/pokemon?limit=151';

// --- Paleta de Cores e Mapeamento de Ícones ---
const COLORS = {
    backgroundWhite: '#F2F2F2',
    cardWhite: '#ffffff',
    textGray: '#666',
    textDark: '#333',
    typeFire: '#FD7D24',
    typeWater: '#4592C4',
    typeGrass: '#9BCC50',
    typePoison: '#B97FC9',
    typeBug: '#729F3F',
    typeElectric: '#EED535',
    typeGround: '#F7DE3F',
    typeRock: '#A38C21',
    typeFighting: '#D56723',
    typeNormal: '#A4ACAF',
};

const TYPE_ICONS = {
    fire: 'fire',
    water: 'water',
    grass: 'leaf',
    poison: 'skull',
    bug: 'bug',
    normal: 'circle',
    electric: 'bolt',
    ground: 'mountain',
    fighting: 'fist-raised',
};

const STAT_MEANINGS = {
    'hp': 'Health Points - Pontos de Vida, indicam o quanto um Pokémon pode aguentar de dano antes de ser nocauteado.',
    'attack': 'Ataque - Determina o poder de golpes físicos do Pokémon.',
    'defense': 'Defesa - Determina a resistência do Pokémon a golpes físicos.',
    'special-attack': 'Ataque Especial - Determina o poder de golpes especiais do Pokémon.',
    'special-defense': 'Defesa Especial - Determina a resistência do Pokémon a golpes especiais.',
    'speed': 'Velocidade - Determina qual Pokémon age primeiro em batalha.',
};

// --- Funções Auxiliares ---
const translateText = async (text) => {
    try {
        const response = await fetch(`https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|pt`);
        const data = await response.json();
        return data.responseData.translatedText;
    } catch (error) {
        console.error('Erro na tradução:', error);
        return "Falha na tradução.";
    }
};

const getCardColor = (type) => {
    const typeName = type.charAt(0).toUpperCase() + type.slice(1);
    return COLORS[`type${typeName}`] || COLORS.textGray;
};

const getTypeIconClass = (type) => {
    const iconName = TYPE_ICONS[type] || 'circle-notch';
    return `fa-solid fa-${iconName}`;
};

const formatStatName = (name) => {
    switch (name) {
        case 'hp': return 'HP';
        case 'attack': return 'ATAQUE';
        case 'defense': return 'DEFESA';
        case 'special-attack': return 'ATK. ESP.';
        case 'special-defense': return 'DEF. ESP.';
        case 'speed': return 'VELOCIDADE';
        default: return name;
    }
};

const getStatMeaning = (name) => {
    return STAT_MEANINGS[name] || "Significado não disponível.";
};

// --- Elementos do DOM ---
const pokemonListElement = document.getElementById('pokemonList');
const searchInput = document.getElementById('searchInput');
const loadingElement = document.getElementById('loading');
const detailsModal = document.getElementById('detailsModal');
const detailsModalContent = document.getElementById('modalDetailsContainer');
const closeModalButton = document.querySelector('.close-button');

const statModal = document.getElementById('statModal');
const statNameElement = document.getElementById('statName');
const statMeaningElement = document.getElementById('statMeaning');
const closeStatModalButton = document.querySelector('.stat-modal-close-button');


let allPokemons = [];

// --- Funções de Renderização e Lógica ---
const fetchPokemons = async () => {
    try {
        loadingElement.style.display = 'flex';
        const response = await fetch(POKEAPI_URL);
        const data = await response.json();
        const pokemonList = data.results;

        const pokemonsWithDetails = await Promise.all(
            pokemonList.map(async (pokemon) => {
                const detailResponse = await fetch(pokemon.url);
                const detailData = await detailResponse.json();
                return {
                    id: detailData.id,
                    name: detailData.name,
                    image: detailData.sprites.other['official-artwork'].front_default,
                    types: detailData.types.map(t => t.type.name),
                };
            })
        );
        allPokemons = pokemonsWithDetails;
        renderPokemonList(allPokemons);
    } catch (error) {
        console.error('Erro ao buscar Pokémon:', error);
        loadingElement.innerHTML = "Falha ao carregar os Pokémon.";
    } finally {
        loadingElement.style.display = 'none';
    }
};

const renderPokemonList = (pokemonsToRender) => {
    pokemonListElement.innerHTML = '';
    pokemonsToRender.forEach(pokemon => {
        const card = document.createElement('div');
        card.className = 'pokemon-card';
        card.style.backgroundColor = getCardColor(pokemon.types[0]);
        card.dataset.pokemonId = pokemon.id;

        const typesHtml = pokemon.types.map(type => `
            <div class="type-badge-list" style="background-color: ${getCardColor(type)};">
                <i class="${getTypeIconClass(type)} type-icon"></i>
            </div>
        `).join('');

        card.innerHTML = `
            <div class="pokemon-info-container">
                <span class="pokemon-number-list">#${String(pokemon.id).padStart(3, '0')}</span>
                <h2 class="pokemon-name-list">${pokemon.name}</h2>
                <div class="types-container-list">
                    ${typesHtml}
                </div>
            </div>
            <img src="${pokemon.image}" alt="${pokemon.name}" class="pokemon-image-list">
        `;

        card.addEventListener('click', () => showPokemonDetails(pokemon.id));
        pokemonListElement.appendChild(card);
    });
};

const showPokemonDetails = async (id) => {
    detailsModal.style.display = 'flex';
    detailsModalContent.innerHTML = `
        <div class="loading-modal">
            <div class="spinner"></div>
            <p>Carregando...</p>
        </div>
    `;

    try {
        const pokemonResponse = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
        const pokemonData = await pokemonResponse.json();

        const speciesResponse = await fetch(pokemonData.species.url);
        const speciesData = await speciesResponse.json();

        const englishDescription = speciesData?.flavor_text_entries.find(entry => entry.language.name === 'en')?.flavor_text.replace(/\s+/g, ' ');
        const translatedDescription = englishDescription ? await translateText(englishDescription) : 'Descrição não disponível.';

        const mainColor = getCardColor(pokemonData.types[0].type.name);

        const typesHtml = pokemonData.types.map(type => `
            <div class="type-badge" style="background-color: ${getCardColor(type.type.name)};">
                <i class="${getTypeIconClass(type.type.name)} type-icon"></i>
                <span class="type-text">${type.type.name}</span>
            </div>
        `).join('');

        const statsHtml = pokemonData.stats.map(stat => `
            <div class="stat-row">
                <div class="stat-name-touch-area" data-stat-name="${stat.stat.name}">
                    <span class="stat-name">${formatStatName(stat.stat.name)}</span>
                </div>
                <span class="stat-value">${stat.base_stat}</span>
                <div class="stat-bar-container">
                    <div class="stat-bar" style="width: ${Math.min(stat.base_stat, 255) / 2.55}%; background-color: ${mainColor};"></div>
                </div>
            </div>
        `).join('');

        const genus = speciesData?.genera.find(entry => entry.language.name === 'en')?.genus;
        const abilities = pokemonData.abilities.map(a => a.ability.name).join(', ');

        detailsModalContent.innerHTML = `
            <div class="modal-header" style="background-color: ${mainColor};">
                <span class="pokemon-number">#${String(pokemonData.id).padStart(3, '0')}</span>
                <h1 class="pokemon-name">${pokemonData.name}</h1>
                <div class="types-container">
                    ${typesHtml}
                </div>
                <img src="${pokemonData.sprites.other['official-artwork'].front_default}" alt="${pokemonData.name}" class="modal-image">
            </div>
            <div class="modal-body">
                <div class="tabs-container">
                    <div class="tab-button" data-tab="sobre">
                        <span>Sobre</span>
                        <div class="tab-indicator" style="background-color: ${mainColor};"></div>
                    </div>
                    <div class="tab-button" data-tab="estatisticas">
                        <span>Estatísticas Base</span>
                        <div class="tab-indicator" style="background-color: ${mainColor}; display: none;"></div>
                    </div>
                </div>
                <div class="content-section" data-tab-content="sobre">
                    <p class="about-text">${translatedDescription}</p>
                    <div class="about-info-section">
                        <div class="about-info-row">
                            <span class="about-info-label">Espécie</span>
                            <span class="about-info-value">${genus}</span>
                        </div>
                        <div class="about-info-row">
                            <span class="about-info-label">Altura</span>
                            <span class="about-info-value">${pokemonData.height / 10} m</span>
                        </div>
                        <div class="about-info-row">
                            <span class="about-info-label">Peso</span>
                            <span class="about-info-value">${pokemonData.weight / 10} kg</span>
                        </div>
                        <div class="about-info-row">
                            <span class="about-info-label">Habilidades</span>
                            <span class="about-info-value">${abilities}</span>
                        </div>
                    </div>
                </div>
                <div class="content-section" data-tab-content="estatisticas">
                    <div class="stats-list">${statsHtml}</div>
                </div>
            </div>
        `;

        // Ativa a primeira aba por padrão
        const sobreTab = detailsModalContent.querySelector('[data-tab="sobre"]');
        handleTabChange(sobreTab);

        // Adiciona os event listeners após a renderização
        document.querySelectorAll('.tab-button').forEach(tab => {
            tab.addEventListener('click', () => handleTabChange(tab));
        });

        document.querySelectorAll('.stat-name-touch-area').forEach(statName => {
            statName.addEventListener('click', () => {
                const statKey = statName.dataset.statName;
                showStatModal(formatStatName(statKey), getStatMeaning(statKey));
            });
        });

    } catch (error) {
        console.error('Erro ao buscar detalhes do Pokémon:', error);
        detailsModalContent.innerHTML = `
            <p>Não foi possível carregar os detalhes deste Pokémon.</p>
        `;
    }
};

const handleTabChange = (selectedTab) => {
    const tabs = document.querySelectorAll('.tab-button');
    const contents = document.querySelectorAll('.content-section');
    const indicators = document.querySelectorAll('.tab-indicator');

    // Esconde todos os indicadores e conteúdos
    indicators.forEach(indicator => indicator.style.display = 'none');
    contents.forEach(content => content.style.display = 'none');
    tabs.forEach(tab => tab.classList.remove('active'));

    // Exibe o indicador e o conteúdo da aba selecionada
    selectedTab.classList.add('active');
    const targetTab = selectedTab.dataset.tab;
    
    selectedTab.querySelector('.tab-indicator').style.display = 'block';
    document.querySelector(`[data-tab-content="${targetTab}"]`).style.display = 'block';
};

const showStatModal = (statName, statMeaning) => {
    statNameElement.textContent = statName;
    statMeaningElement.textContent = statMeaning;
    statModal.style.display = 'flex';
};


// --- Eventos ---
searchInput.addEventListener('input', (event) => {
    const query = event.target.value.toLowerCase();
    const filtered = allPokemons.filter(pokemon =>
        pokemon.name.toLowerCase().includes(query) ||
        String(pokemon.id).padStart(3, '0').includes(query)
    );
    renderPokemonList(filtered);
});

closeModalButton.addEventListener('click', () => {
    detailsModal.style.display = 'none';
});

detailsModal.addEventListener('click', (event) => {
    if (event.target === detailsModal) {
        detailsModal.style.display = 'none';
    }
});

closeStatModalButton.addEventListener('click', () => {
    statModal.style.display = 'none';
});

statModal.addEventListener('click', (event) => {
    if (event.target === statModal) {
        statModal.style.display = 'none';
    }
});

// Inicialização
document.addEventListener('DOMContentLoaded', fetchPokemons);