import os

def create_structure():
    # Define the project structure
    # Keys are directories, Values are lists of filenames to create inside them
    structure = {
        "src": [],
        "src/assets": [],
        "src/components": [],
        "src/components/ui": [
            "Card.tsx", "Button.tsx", "Input.tsx", "Modal.tsx"
        ],
        "src/components/calculator": [
            "InputGroup.tsx", "ResultsChart.tsx", "ComparisonTable.tsx"
        ],
        "src/components/layout": [
            "Header.tsx", "Footer.tsx", "Layout.tsx"
        ],
        "src/data": [
            "types.ts", "index.ts"
        ],
        "src/data/years": [
            "fy2024-25.ts"
            # Future years go here (e.g., fy2025-26.ts)
        ],
        "src/engine": [
            "taxes.ts", "loan.ts", "lease.ts", "index.ts"
        ],
        "src/hooks": [
            "useCalculator.ts"
        ],
        "src/pages": [
            "Calculator.tsx", "Assumptions.tsx"
        ],
        "src/state": [
            "store.ts", "schema.ts", "migrations.ts", "url-manager.ts"
        ],
        "src/utils": [
            "formatting.ts"
        ]
    }

    print("🚀 Starting project scaffolding...")

    for folder, files in structure.items():
        # Create the directory
        try:
            os.makedirs(folder, exist_ok=True)
            print(f"   📂 Created directory: {folder}")
        except OSError as e:
            print(f"   ❌ Error creating directory {folder}: {e}")

        # Create the files inside
        for filename in files:
            filepath = os.path.join(folder, filename)
            if not os.path.exists(filepath):
                with open(filepath, 'w', encoding='utf-8') as f:
                    # Add a small comment so the file isn't totally empty
                    f.write(f"// {filename} - Placeholder\n")
                print(f"      📄 Created file: {filename}")
            else:
                print(f"      ⚠️  File already exists: {filename}")

    print("\n✅ Scaffolding complete! You can now paste the content.")

if __name__ == "__main__":
    create_structure()