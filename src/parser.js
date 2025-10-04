export class Parser {
    constructor(tokens) {
        this.tokens = tokens;
        this.current = 0;
    }

peek (offset = 0) {
    const index = this.current + offset;

    if(index < 0) {
        return this.tokens[0] || {type: 'EOF', value: ''};
    }

    if(index >= this.tokens.length){
        return this.tokens[this.tokens.length - 1] || {type: 'EOF', value:''};
    }

    return this.tokens[index];
}

isAtEnd() {
    return this.peek().type === 'EOF';
}

advance(){

    let tok = this.tokens[this.current];
    if(!this.isAtEnd()){
        this.current++;
    }
    return tok;
}

check (...types){
    if(this.isAtEnd()){
        return false;
    }

    const currentType = this.peek().type;
    return types.includes(currentType);
}

checkValue(type, value){
    if(this.isAtEnd()){
        return false;
    }

    const token = this.peek();
    return token.type === type && token.value === value;
}

checkSequence(types){
    for(let i = 0; i < types.length; i++){
        if(this.peek(i).type !== types[i]){
            return false;
        }
    }
}

match(...types){
    if(this.check(...types)){
        this.advance();
        return true;
    }
    return false;
}

matchValue(type, value){
    if(this.checkValue(type,value)){
        this.advance();
        return true;
    }
    return false;
}

consume(type, message){
    if(this.check(type)){
        return this.advance();
    }

    const current = this.peek();
    const position = this.getPosition();

    const defaultMessage = `Expected ${type} but got ${current.type} ('${current.value}')`;
    const fullMessage = message || defaultMessage;

    throw new Error(
        `${fullMessage} at line ${position.line}`
    );
}

consumeValue(type, value, message) {
        if (this.checkValue(type, value)) {
            return this.advance();
        }
        
        const current = this.peek();
        const defaultMessage = `Expected ${type}('${value}') but got ${current.type}('${current.value}')`;
        
        throw new Error(message || defaultMessage);
    }

getPosition() {
        const token = this.peek();
        
        return {
            line: token.line ?? 'unknown',
            column: token.column ?? 'unknown',
            position: token.position ?? this.current,
            token: token,
            index: this.current
        };
}

isMatchingEnd(envName){
    if(this.current + 3 >= this.tokens.length){
        return false;
    }

    const token0 = this.tokens[this.current];      // \end
    const token1 = this.tokens[this.current + 1];  // {
    const token2 = this.tokens[this.current + 2];  // envName
    const token3 = this.tokens[this.current + 3];  // }

    return (
        token0.type === 'COMMAND' && 
        token0.value === 'end' &&
        token1.type === 'LBRACE' &&
        token2.type === 'CONTENT' &&
        token2.value === envName &&
        token3.type === 'RBRACE'
    );
}

previous() {
    return this.tokens[this.current - 1];
}


isBeginEnvironment() {
        return this.checkValue('COMMAND', 'begin');
    }

isEndEnvironment() {
    return this.checkValue('COMMAND', 'end');
    }

peekEnvironmentName() {
        if (!this.check('COMMAND')) {
            return null;
        }
        
        // Pattern: COMMAND LBRACE TEXT RBRACE
        if (this.peek(1).type === 'LBRACE' && 
            this.peek(2).type === 'TEXT' &&
            this.peek(3).type === 'RBRACE') {
            return this.peek(2).value;
        }
        
        return null;
}

parse(){
    return JSON.stringify(this.parseDocument(),null,2);
}

parseDocument(){
    const statement = [];

    while(!this.isAtEnd()){
        const stmnt = this.parseStatement();
        if(stmnt){
            statement.push(stmnt);
        }
    }
    return {
        type : 'document',
        children : statement
    }
}

parseStatement() {
    if(this.check('COMMAND')){
        if(this.peek().value === 'begin'){
            return this.parseEnvironment();
        }

        else if(this.peek() === 'end'){
            throw new Error(`Unexpected \\end at ${this.getPosition()}`);
        }

        else {
            return this.parseCommand();
        }
    }
    else if(this.check('MATH_IN')){
        return this.parseMathInline();
    }
    else if(this.check('MATH_DIS')){
        return this.parseMathDisplay();
    }
    else if (this.check('CONTENT')) {
        return this.parseText();
    } 
    else if (this.check('WHITESPACE') || this.check('NEWLINE')) {
        return this.parseWhitespace();
    } 
    else if (this.check('COMMENT')) {
        return this.parseComment();
    }
    else{
        console.warn(`Unknow token of type : ${this.peek().type}, skipping token`);
        this.advance();
        return null;
    }
}

parseCommand(){

    const nameToken = this.advance();
    const name = nameToken.value;
    const args = [];

    while(this.check('LBRACE')){
        this.advance();
        const content = this.parseContent();

        this.consume('RBRACE', `Expected '}' after command for argument \\${name}`);

        args.push(content);
    }

    return{
        type: 'command',
        name: name,
        args: args,
        position: nameToken.position
    };
}

parseEnvironment(){
    const beginToken = this.advance();

    this.consume('LBRACE', "Expected '{' after \\begin");

    const envNameToken = this.consume('CONTENT', "Expected environment name");
    const envName = envNameToken.value;

    this.consume('RBRACE', `Expected '}' after environment name '${envName}'`);

    const content = this.parseEnvironmentContent(envName);

    this.consume('COMMAND', `Expected \\end for environment \\${envName}`);
    const endCommand = this.previous().value;

    if(endCommand !== 'end'){
        throw new Error(`Expected \\end, got \\${endCommand}`);
    }

    this.consume('LBRACE', "Expected '{' after \\end");

    const endEnvNameToken = this.consume('CONTENT', "Expected environment name after \\end");
    const endEnvName = endEnvNameToken.value;

    this.consume('RBRACE', `Expected '}' after environment name '${endEnvName}'`);

    if (envName !== endEnvName){
        throw new Error(
         `Environment mismatch: \\begin{${envName}} ... \\end{${endEnvName}}`
        );
    }

    return {
        type: 'environment',
        name: envName,
        content: content,
        position: beginToken.position
    };
}

parseEnvironmentContent(envName){
    const statement = [];

    while(!this.isAtEnd()){
        if(this.isMatchingEnd(envName)){
            break;
        }
        const stmt = this.parseStatement();
        if(stmt){
            statement.push(stmt);
        }

        return{
            type: 'content',
            items: statement
        };
    }
}

parseMathInline() {
    const openToken = this.advance(); // consume opening '$'
        
    const content = this.parseMathContent('MATH_IN');
        
    this.consume('MATH_IN', "Expected closing '$' for inline math");
        
    return {
        type: 'math',
        inline: true,
        content: content,
        position: openToken.position
    };
}

parseMathDisplay() {
    const openToken = this.advance(); // consume opening '$$'
        
    const content = this.parseMathContent('MATH_DIS');
        
    this.consume('MATH_DIS', "Expected closing '$$' for display math");
        
    return {
        type: 'math',
        inline: false,
        content: content,
        position: openToken.position
    };
}

parseMathContent(closingDelimiter) {
    let content = '';
        
    // Collect everything until we hit the closing delimiter
    while (!this.isAtEnd() && !this.check(closingDelimiter)) {
        if (this.check('COMMAND')) {
            // Handle math commands like \frac{a}{b}, \sum, etc.
            const cmd = this.advance();
            content += `\\${cmd.value}`;
                
            // If command has arguments, parse them
            if (this.check('LBRACE')) {
                content += '{';
                this.advance(); // consume '{'
                    
                // Recursively parse math content in argument
                content += this.parseMathContent('RBRACE');
                    
                this.consume('RBRACE', "Expected '}' in math command");
                content += '}';
            }
        } 
        else if (this.check('RBRACE')) {
            // This closes an argument, not the math mode
            break;
        }
        else {
            // Regular text, whitespace, operators, etc.
            content += this.advance().value;
        }
    }
        
    return content.trim();
}

parseContent() {
    const items = [];
        
    // Parse until we hit a closing brace
    while (!this.isAtEnd() && !this.check('RBRACE')) {
        const stmt = this.parseStatement();
        if (stmt) items.push(stmt);
    }
        
    return {
        type: 'content',
        items: items
    };
}

parseText() {
    const token = this.advance();
    return {
        type: 'text',
        value: token.value,
        position: token.position
    };
}

}
