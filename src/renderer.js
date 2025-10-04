function render(node){

const getTagForCommand = (commandName) => {
  const commandMap = {
    textbf: 'strong',
    textit: 'em',
    section: 'h1',
    subsection: 'h2',
    // Add other command mappings here
  };
  return commandMap[commandName];
};

switch (node.type){
    case 'document' :
       return (
        <div>
            {node.children.map((child, index) =>(
                <render key={index} node={child} />
            ))}
        </div>
       );
    case 'command' :
        const tag = getTagForCommand(node.name)
        return (
            <tag>
                {node.args.map((arg, index) =>(
                    <render key={index} node={arg} />
                ))}
            </tag>
        );
    case 'environment' :
        if(node.name === 'itemize'){
            return (
                <ul>
                    <render node={node.content} />
                </ul>
            )
        }
        else {
            return(
                <div>
                <render node={node.content} />
                </div>
            )
        }
    case 'content' :
        return(
            <div>
                {node.items.map((item,index) =>(
                    <render key={index} node={item} />
                ))}
            </div>
        )
    case 'text' :
        return node.value;
    default :
    console.warn(`Unknown AST node type: ${node.type}`);
    return null;
}
}