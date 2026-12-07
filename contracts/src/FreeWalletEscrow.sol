// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IERC20
 * @notice Interface minimale ERC20 (USDC).
 */
interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
    function balanceOf(address account) external view returns (uint256);
}

/**
 * @title FreeWalletEscrow
 * @notice Escrow à usage unique pour une commande « send to phone ».
 *
 * Modèle (voir NOTES.md §7) :
 *  - Déployé PAR Alice (via la factory CREATE2) ; elle paie le gas de création.
 *  - N'a AUCUNE clé privée : obéit uniquement à son code.
 *  - Alice dépose les USDC ; Bob réclame en fournissant la préimage du claimHash ;
 *    ou après la deadline, remboursement automatique à Alice.
 *  - Alice n'est PAS authority : paramètres figés au déploiement, aucun pouvoir
 *    unilatéral sur les fonds.
 *
 * Machine à états : VIDE -> FINANCE -> (RECLAME | REMBOURSE)
 */
contract FreeWalletEscrow {
    enum State {
        Empty,     // déployé, sans fonds
        Funded,    // USDC déposés
        Claimed,   // réclamé par Bob
        Refunded   // remboursé à Alice
    }

    /// @notice Token (USDC).
    IERC20 public immutable token;
    /// @notice Adresse qui a déposé (Alice) et qui recevra un éventuel refund.
    address public immutable depositor;
    /// @notice keccak256(preimage) : le code secret fourni à Bob.
    bytes32 public immutable claimHash;
    /// @notice Fin de la fenêtre de claim.
    uint64 public immutable deadline;
    /// @notice Hash d'affichage de la commande (rattachement hors-chaîne).
    bytes32 public immutable orderId;

    State public state;

    event Funded(address indexed by, uint256 amount);
    event Claimed(address indexed to, uint256 amount);
    event Refunded(address indexed to, uint256 amount);

    error NotDepositor();
    error InvalidState(State current);
    error InvalidPreimage();
    error DeadlinePassed();
    error DeadlineNotReached();
    error EmptyAmount();
    error TransferFailed();

    modifier onlyDepositor() {
        if (msg.sender != depositor) revert NotDepositor();
        _;
    }

    constructor(
        address _token,
        address _depositor,
        bytes32 _claimHash,
        uint64 _deadline,
        bytes32 _orderId
    ) {
        token = IERC20(_token);
        depositor = _depositor;
        claimHash = _claimHash;
        deadline = _deadline;
        orderId = _orderId;
        state = State.Empty;
    }

    /**
     * @notice Alice dépose les USDC dans l'escrow.
     * @dev Appelée par Alice après approbation ERC20 vers ce contrat.
     */
    function deposit(uint256 amount) external onlyDepositor {
        if (state != State.Empty) revert InvalidState(state);
        if (amount == 0) revert EmptyAmount();
        if (!token.transferFrom(msg.sender, address(this), amount)) revert TransferFailed();
        state = State.Funded;
        emit Funded(msg.sender, amount);
    }

    /**
     * @notice Bob réclame les fonds avec le code secret.
     * @param preimage Le code secret fourni par Alice dans le lien.
     * @param recipient Adresse on-chain de destination.
     * @dev Comparable au pattern HTLC (hashlock, sans timelock côté claim).
     */
    function claim(bytes calldata preimage, address recipient) external {
        if (state != State.Funded) revert InvalidState(state);
        if (block.timestamp >= deadline) revert DeadlinePassed();
        if (keccak256(preimage) != claimHash) revert InvalidPreimage();
        if (recipient == address(0)) revert InvalidPreimage();

        uint256 amount = token.balanceOf(address(this));
        state = State.Claimed;
        if (!token.transfer(recipient, amount)) revert TransferFailed();
        emit Claimed(recipient, amount);
    }

    /**
     * @notice Après la deadline, rembourse les fonds à Alice.
     * @dev Callable par n'importe qui (garde-fou), mais l'argent ne peut aller
     *      qu'à `depositor`.
     */
    function refund() external {
        if (state != State.Funded) revert InvalidState(state);
        if (block.timestamp < deadline) revert DeadlineNotReached();

        uint256 amount = token.balanceOf(address(this));
        state = State.Refunded;
        if (!token.transfer(depositor, amount)) revert TransferFailed();
        emit Refunded(depositor, amount);
    }
}
