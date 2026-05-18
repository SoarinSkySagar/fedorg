#!/usr/bin/env python3
"""
Partition a chest X-ray dataset (CheXpert / NIH format) into N equal shards.

Usage:
    python scripts/partition-dataset.py \
        --input-dir /data/chexpert \
        --output-dir /data/partitions \
        --n-partitions 4 \
        --label-col Pneumonia \
        --seed 42

Outputs:
    /data/partitions/partition_0/
    /data/partitions/partition_1/
    ...
Each partition has train.csv + val.csv + the image symlinks.
"""

import argparse
import csv
import os
import random
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description="Partition chest X-ray dataset")
    parser.add_argument("--input-dir", required=True)
    parser.add_argument("--output-dir", required=True)
    parser.add_argument("--n-partitions", type=int, default=4)
    parser.add_argument("--label-col", default="Pneumonia")
    parser.add_argument("--seed", type=int, default=42)
    args = parser.parse_args()

    random.seed(args.seed)
    input_dir = Path(args.input_dir)
    output_dir = Path(args.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    train_csv = input_dir / "train.csv"
    val_csv = input_dir / "valid.csv"

    def load_csv(path):
        with open(path) as f:
            reader = csv.DictReader(f)
            return list(reader), reader.fieldnames

    train_rows, fieldnames = load_csv(train_csv)
    val_rows, _ = load_csv(val_csv)

    random.shuffle(train_rows)
    random.shuffle(val_rows)

    n = args.n_partitions
    train_shards = [train_rows[i::n] for i in range(n)]
    val_shards = [val_rows[i::n] for i in range(n)]

    for i in range(n):
        part_dir = output_dir / f"partition_{i}"
        part_dir.mkdir(exist_ok=True)

        for split, rows in [("train", train_shards[i]), ("val", val_shards[i])]:
            out_csv = part_dir / f"{split}.csv"
            with open(out_csv, "w", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=fieldnames)
                writer.writeheader()
                writer.writerows(rows)

            for row in rows:
                src = input_dir / row["Path"]
                dst = part_dir / row["Path"]
                dst.parent.mkdir(parents=True, exist_ok=True)
                if src.exists() and not dst.exists():
                    os.symlink(src.resolve(), dst)

        pos = sum(1 for r in train_shards[i] if r.get(args.label_col, "0") == "1")
        print(
            f"Partition {i}: {len(train_shards[i])} train "
            f"({pos} positive), {len(val_shards[i])} val"
        )


if __name__ == "__main__":
    main()
