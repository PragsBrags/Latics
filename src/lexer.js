export class Lexer {
    constructor(inputText) {
        this.inputText = inputText;
        this.tokens = [];
        this.currentIndex = 0;
    }

    advance() {
        let char;
        char = this.inputText[this.currentIndex];
        this.currentIndex++;
        return char;
    }

    atEnd(){
        return this.currentIndex >= this.inputText.length;
    }

    peek(){
        return this.inputText[this.currentIndex];
    }

    skipwhites(){
        while(!this.atEnd() && /\s/.test(this.inputText[this.currentIndex])){
            this.currentIndex++;
        }
    }

    readcommand(){
        let command =""
        while (!this.atEnd() && /[a-zA-Z]/.test(this.peek())){
            command = command + this.advance();
        }
        return command;
    }

    tokenize() {
        while (!this.atEnd()) {
            this.skipwhites();
            if (this.atEnd()) break;

            const char = this.peek();

            if (char === '\\') {
                // Handle command names
                this.advance(); // Consume '\'
                if(this.peek() === '$'){
                    this.advance
                    if(this.peek() === '$'){
                        this.advance();
                        this.tokens.push({type: 'MATH_DIS', value: '$'});
                    }
                    else{
                        this.tokens.push({type: 'MATH_IN', value: '$'});
                    }
                }
                const commandName = this.readcommand();
                this.tokens.push({ type: 'COMMAND', value: commandName });
            } else if (char === '{') {
                // Handle left brace
                this.advance();
                this.tokens.push({ type: 'LBRACE', value: '{' });
            } else if (char === '}') {
                // Handle right brace
                this.advance();
                this.tokens.push({ type: 'RBRACE', value: '}' });
            } else if(char === '$'){
                    this.advance();
                    if(this.peek() === '$'){
                        this.advance();
                        this.tokens.push({type: 'MATH_DIS', value: '$$'});
                    }
                    else{
                        this.tokens.push({type: 'MATH_IN', value: '$'});
                    }
            } else if(char === '\n'){
                this.advance();
                this.tokens.push({ type: 'NEWLINE', value: ' ' });
            } 
            else {
                // Handle content
                let content = "";
                while (!this.atEnd() && !'\\{}'.includes(this.peek())) {
                    content += this.advance();
                }

                if (content.length > 0) {
                    content = content.trim();
                    this.tokens.push({ type: 'CONTENT', value: content });
                }
            }
        }
        this.tokens.push({ type: 'EOF' });
        return JSON.stringify(this.tokens,null,2);

    }   
}

