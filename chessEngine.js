export function createStartingBoard() {
    return [
        ["bR", "bN", "bB", "bQ", "bK", "bB", "bN", "bR"],
        ["bP", "bP", "bP", "bP", "bP", "bP", "bP", "bP"],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        [null, null, null, null, null, null, null, null],
        ["wP", "wP", "wP", "wP", "wP", "wP", "wP", "wP"],
        ["wR", "wN", "wB", "wQ", "wK", "wB", "wN", "wR"],
    
    ]
}

export function findKing(board, color) {
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            if(board[row][col] === color + "K") {
                return {row, col}
            }
        }
    }
    return null
}

export function getPieceAttacks(board, row, col) {
    const piece = board[row][col]
    if(!piece) {
        return []
    }
    const color = piece[0]
    const type = piece[1]
    const attacks = []
    if(type === "P") {
        const direction = color === "w" ? -1 : 1
        for(const offset of [-1, 1]) {
            const targetRow = row + direction
            const targetCol = col + offset
            if(targetRow >= 0 && targetRow <= 7 && targetCol >= 0 && targetCol <= 7) {
                attacks.push({row: targetRow, col: targetCol})
            }
        }
    }

    if(type === "N") {
        const directions = [[-2, -1], [-2, 1], [-1, -2,], [-1, 2], [1, -2], [1 ,2], [2, -1], [2, 1]]
        for(const[rowChange, colChange] of directions) {
            const targetRow = row + rowChange
            const targetCol = col + colChange
            if(targetRow >= 0 && targetRow <= 7 && targetCol >= 0 && targetCol <= 7) {
                attacks.push({row: targetRow, col: targetCol})
            }
        }
    }

    if(type === "B" || type === "R" || type === "Q" || type === "K") {
        const directions = []
        if(type === "B" || type === "Q" || type === "K") {
            directions.push([-1, -1], [-1, 1], [1, -1], [1, 1])
        }
        if(type === "R" || type === "Q" || type === "K") {
            directions.push([-1, 0], [1, 0], [0, -1], [0, 1])
        }
        for(const [rowChange, colChange] of directions) {
            let targetRow = row + rowChange
            let targetCol = col + colChange
            while(targetRow >= 0 && targetRow <= 7 && targetCol >= 0 && targetCol <= 7) {
                attacks.push({row: targetRow, col: targetCol})
                if(board[targetRow][targetCol]) {
                    break
                }
                if(type === "K") {
                    break
                }

                targetRow += rowChange
                targetCol += colChange
            }
        }
    }
    return attacks
}

export function isSquareAttacked(board, row, col, attackingColor) {
    for(let r = 0; r < 8; r++) {
        for(let c = 0; c < 8; c++) {
            const piece = board[r][c]
            if(piece && piece[0] === attackingColor) {
                const attacks = getPieceAttacks(board, r, c)
                if(attacks.some(move => move.row === row && move.col === col)) {
                    return true
                }
            }
        }
    }
    return false
}

export function isKingInCheck(board, color) {
    const king = findKing(board, color) 
    if(!king) {
        return false
    }
    const attackingColor = color === "w" ? "b" : "w"
    return isSquareAttacked(board, king.row, king.col, attackingColor)
}

function simulateMove(board, fromRow, fromCol, toRow, toCol) {
    const newBoard = board.map(row => [...row])
    newBoard[toRow][toCol] = newBoard[fromRow][fromCol]
    newBoard[fromRow][fromCol] = null
    return newBoard
}

export function getLegalMoves(board, row, col, castlingRights = null, enPassantTarget = null) {
    const piece = board[row][col]
    if(!piece) {
        return []
    }

    const color = piece[0]
    const possibleMoves = getPieceMoves(board, row, col, castlingRights, enPassantTarget) 
    const legalMoves = []

    for(const move of possibleMoves) {
        const newBoard = simulateMove(board, row, col, move.row, move.col)
        if(move.enPassant) {
            newBoard[row][move.col] = null
        }
        if(!isKingInCheck(newBoard, color)) {
            legalMoves.push(move)
        }
    }

    return legalMoves
}

export function hasAnyLegalMoves(board, color, castlingRights = null, enPassantTarget = null) {
    for(let row = 0; row < 8; row++) {
        for(let col = 0; col < 8; col++) {
            const piece = board[row][col]
            if(piece && piece[0] === color) {
                const moves = getLegalMoves(board, row, col, castlingRights, enPassantTarget)
                if(moves.length > 0) {
                    return true
                }
            }
        }
    }
    return false
}

export function getPieceMoves(board, row, col, castlingRights = null, enPassantTarget = null) {
    const piece = board[row][col]
    if(!piece) {
        return[]
    }
    
    const color = piece[0]
    const type = piece[1]
    const moves = []
    function addMove(targetRow, targetCol) {
        if(targetRow < 0 || targetRow > 7 || targetCol < 0 || targetCol > 7) {
            return false
        }
        const target = board[targetRow][targetCol]
        if(target && target[0] === color) return false
        if(target && target[1] === "K") return false
        moves.push({row: targetRow, col: targetCol})

        return !target
    }

    if(type === "P") {
        const direction = color === "w" ? -1 : 1
        const startingRow = color === "w" ? 6 : 1
        const oneStep = row + direction
        if(oneStep >= 0 && oneStep <= 7 && !board[oneStep][col]) {
            moves.push({row: oneStep, col: col})
            const twoStep = row + direction * 2 
            if(row === startingRow && !board[twoStep][col]) {
                moves.push({row: twoStep, col: col})
            }
        }
        for(const offset of [-1, 1]) {
            const targetCol = col + offset
            const targetRow = row + direction
            if(targetRow >= 0 && targetRow <= 7 && targetCol >= 0 && targetCol <= 7) {
                const target = board[targetRow][targetCol]
                if(target && target[0] !== color) {
                    moves.push({row: targetRow, col: targetCol})
                }
            }
        }
    }

    if(type === "P" && enPassantTarget) {
        const direction = color === "w" ? -1 : 1
        if(row === (color === "w" ? 3 : 4)) {
            for(const colOffset of [-1, 1]) {
                const targetCol = col + colOffset
                const targetRow = row + direction
                if(targetCol >= 0 && targetCol < 8 && targetRow >= 0 && targetRow < 8 && enPassantTarget.row === targetRow && enPassantTarget.col === targetCol && board[row][targetCol] === (color === "w" ? "bP" : "wP")) {
                    moves.push({row: targetRow, col: targetCol, enPassant: true})
                }
            }
        }
    }

    if(type === "N") {
        const directions = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]]
        for(const[rowChange, colChange] of directions) {
            addMove(row + rowChange, col + colChange)
        }
    }

    if(type === "B" || type === "R" || type === "Q") {
        const directions = []
        if(type === "B" || type === "Q") {
            directions.push([-1, -1], [-1, 1], [1, -1], [1, 1])
        }
        if(type === "R" || type === "Q") {
            directions.push([-1, 0], [1, 0], [0, -1], [0, 1])
        }
        for(const [rowChange, colChange] of directions) {
            let targetRow = row + rowChange
            let targetCol = col + colChange
            while(addMove(targetRow, targetCol)) {
                targetRow += rowChange
                targetCol += colChange
            }
        }
    }


    if(type === "K") {
        for(let rowChange = -1; rowChange <= 1; rowChange++) {
            for(let colChange = -1; colChange <= 1; colChange ++) {
                if(rowChange === 0 && colChange === 0) {
                    continue
                }
                addMove(row + rowChange, col + colChange)
            }
        }
    }

    if(type === "K" && castlingRights) {
        const enemyColor = color === "w" ? "b" : "w"
        const startingRow = color === "w" ? 7 : 0
        if(row === startingRow && col === 4 && !isKingInCheck(board, color)) {
            const kingSideRight = color === "w" ? castlingRights.whiteKingSide : castlingRights.blackKingSide
            if(kingSideRight && board[startingRow][7] === color + "R" && !board[startingRow][5] && !board[startingRow][6] && !isSquareAttacked(board, startingRow, 5, enemyColor) && !isSquareAttacked(board, startingRow, 6, enemyColor)) {
                moves.push({row: startingRow, col: 6, castle: "kingSide"})
            }
            const queenSideRight = color === "w" ? castlingRights.whiteQueenSide : castlingRights.blackQueenSide
            if(queenSideRight && board[startingRow][0] === color + "R" && !board[startingRow][1] && !board[startingRow][2] && !board[startingRow][3] && !isSquareAttacked(board, startingRow, 3, enemyColor) && !isSquareAttacked(board, startingRow, 2, enemyColor)) {
                moves.push({row: startingRow, col: 2, castle: "queenSide"})
            }
        }
    }

    return moves
}