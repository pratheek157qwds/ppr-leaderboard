document.addEventListener('DOMContentLoaded', () => {
    const screen = document.getElementById('leaderboard-nui');
    const closeBtn = document.getElementById('close-button');
    const totalCirculationEl = document.getElementById('total-circulation');
    const listRowsContainer = document.getElementById('list-rows-container');

    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    function setupAvatar(imgElement, fallbackElement, avatarSrc) {
        if (!avatarSrc || avatarSrc.trim() === "" || avatarSrc === "null") {
            imgElement.style.display = 'none';
            fallbackElement.style.display = 'flex';
            return;
        }

        let src = avatarSrc;
        if (!src.startsWith('http') && !src.startsWith('data:image')) {
            src = 'data:image/png;base64,' + src;
        }

        imgElement.src = src;
        imgElement.style.display = 'none';
        fallbackElement.style.display = 'flex';

        imgElement.onload = () => {
            imgElement.style.display = 'block';
            fallbackElement.style.display = 'none';
        };

        imgElement.onerror = () => {
            imgElement.style.display = 'none';
            fallbackElement.style.display = 'flex';
        };
    }

    function closeUI() {
        screen.classList.remove('active');
        fetch(`https://${GetParentResourceName()}/close`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({})
        }).catch(err => {
            console.log('Not in FiveM environment, closing locally.');
        });
    }

    closeBtn.addEventListener('click', closeUI);
    window.addEventListener('keyup', (e) => {
        if (e.key === 'Escape') {
            closeUI();
        }
    });

    function updateLeaderboard(players) {
        listRowsContainer.innerHTML = '';

        let totalCirculation = 0;
        players.forEach(p => {
            const cash = Number(p.cash) || 0;
            const bank = Number(p.bank) || 0;
            const savings = Number(p.savings) || 0;
            totalCirculation += (cash + bank + savings);
        });
        totalCirculationEl.textContent = formatCurrency(totalCirculation);

        const sortedPlayers = [...players].sort((a, b) => {
            const wealthA = (Number(a.cash) || 0) + (Number(a.bank) || 0) + (Number(a.savings) || 0);
            const wealthB = (Number(b.cash) || 0) + (Number(b.bank) || 0) + (Number(b.savings) || 0);
            return wealthB - wealthA;
        });

        for (let i = 1; i <= 3; i++) {
            const player = sortedPlayers[i - 1];
            const pedestal = document.getElementById(`podium-rank-${i}`);
            
            if (player) {
                pedestal.style.opacity = '1';
                pedestal.style.pointerEvents = 'auto';

                const cash = Number(player.cash) || 0;
                const bank = Number(player.bank) || 0;
                const savings = Number(player.savings) || 0;
                const totalWealth = cash + bank + savings;

                document.getElementById(`name-${i}`).textContent = player.name || 'Unknown';
                document.getElementById(`wealth-${i}`).textContent = formatCurrency(totalWealth);
                
                const imgEl = document.getElementById(`avatar-${i}`);
                const fallbackEl = imgEl.nextElementSibling;
                setupAvatar(imgEl, fallbackEl, player.avatar);

                const breakdownEl = document.getElementById(`breakdown-${i}`);
                breakdownEl.innerHTML = `
                    <span>Cash: ${formatCurrency(cash)}</span>
                    <span>Bank: ${formatCurrency(bank)}</span>
                    ${savings > 0 ? `<span>Savings: ${formatCurrency(savings)}</span>` : ''}
                `;
            } else {
                pedestal.style.opacity = '0.3';
                pedestal.style.pointerEvents = 'none';
                document.getElementById(`name-${i}`).textContent = 'Vacancy';
                document.getElementById(`wealth-${i}`).textContent = '$0';
                const imgEl = document.getElementById(`avatar-${i}`);
                const fallbackEl = imgEl.nextElementSibling;
                setupAvatar(imgEl, fallbackEl, '');
            }
        }

        const remainingPlayers = sortedPlayers.slice(3, 10);
        if (remainingPlayers.length === 0) {
            const emptyEl = document.createElement('div');
            emptyEl.className = 'loading-state';
            emptyEl.innerHTML = `
                <span class="material-icons-round">info</span>
                <p>No additional records found</p>
            `;
            listRowsContainer.appendChild(emptyEl);
            return;
        }

        remainingPlayers.forEach((player, index) => {
            const rank = index + 4;
            const cash = Number(player.cash) || 0;
            const bank = Number(player.bank) || 0;
            const savings = Number(player.savings) || 0;
            const totalWealth = cash + bank + savings;

            const row = document.createElement('div');
            row.className = 'leaderboard-row';
            row.innerHTML = `
                <div class="row-rank">${rank}</div>
                <div class="row-player-info">
                    <div class="row-avatar">
                        <img src="" alt="Avatar" style="display:none;">
                        <span class="avatar-fallback material-icons-round">person</span>
                    </div>
                    <span class="row-name">${player.name || 'Unknown'}</span>
                </div>
                <div class="row-wealth-container">
                    <span class="row-total-wealth">${formatCurrency(totalWealth)}</span>
                    <span class="row-mini-details">
                        C: ${formatCurrency(cash)} | B: ${formatCurrency(bank)} ${savings > 0 ? `| S: ${formatCurrency(savings)}` : ''}
                    </span>
                </div>
            `;

            const imgEl = row.querySelector('.row-avatar img');
            const fallbackEl = row.querySelector('.avatar-fallback');
            setupAvatar(imgEl, fallbackEl, player.avatar);

            listRowsContainer.appendChild(row);
        });
    }

    window.addEventListener('message', (event) => {
        const item = event.data;
        if (item.action === 'showLeaderboard') {
            if (item.serverTitle) {
                document.getElementById('server-title').textContent = item.serverTitle;
            }
            updateLeaderboard(item.players || []);
            screen.classList.add('active');
        } else if (item.action === 'hideLeaderboard') {
            screen.classList.remove('active');
        }
    });
});
