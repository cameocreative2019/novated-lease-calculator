import os

def collect_codebase(root_dir, output_file):
    # Extensions to include - focusing on TypeScript/React codebase
    extensions = {'.ts', '.tsx'}
    
    # Directories to exclude
    exclude_dirs = {'node_modules', '.git', 'dist', 'build', 'coverage', '.next', '.vscode'}
    
    with open(output_file, 'w', encoding='utf-8') as outfile:
        for root, dirs, files in os.walk(root_dir):
            # Modify dirs in-place to skip excluded directories and hidden directories
            dirs[:] = [d for d in dirs if d not in exclude_dirs and not d.startswith('.')]
            
            for file in files:
                # Skip hidden files and python files
                if file.startswith('.') or file.endswith('.py'):
                    continue
                
                # Check extension
                _, ext = os.path.splitext(file)
                if ext in extensions:
                    file_path = os.path.join(root, file)
                    relative_path = os.path.relpath(file_path, root_dir)
                    
                    try:
                        with open(file_path, 'r', encoding='utf-8') as infile:
                            content = infile.read()
                            
                        outfile.write(f"--- {relative_path} ---\n")
                        outfile.write(content)
                        outfile.write("\n\n")
                        print(f"Processed: {relative_path}")
                    except Exception as e:
                        print(f"Error reading {relative_path}: {e}")

if __name__ == "__main__":
    # Current directory
    root_directory = os.getcwd()
    output_filename = "codebase_context.txt"
    
    print(f"Scanning directory: {root_directory}")
    collect_codebase(root_directory, output_filename)
    print(f"Done. Output written to {output_filename}")
