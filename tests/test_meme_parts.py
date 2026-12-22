"""scripts/meme_parts.py: cutting meme.js into games/meme-src/ and joining it back never loses or moves a byte."""
import importlib.util
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location('meme_parts', ROOT / 'scripts/meme_parts.py')
mp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mp)

A, B, C = b'(function () {\n  // one\n  var a = 1;\n', b'  // two\n  var b = 2;\n', b'  // three\n})();\n'
HEADS = [b'(function () {\n', b'  // two\n', b'  // three\n']


class MemeParts(unittest.TestCase):
    def test_cut_gives_back_the_same_parts(self):
        self.assertEqual(mp.cut(A + B + C, HEADS), [A, B, C])

    def test_an_edit_in_the_joined_file_lands_in_its_own_part(self):
        edited = B.replace(b'2', b'22') + b'  var more = 3;\n'
        self.assertEqual(mp.cut(A + edited + C, HEADS), [A, edited, C])

    def test_a_missing_repeated_or_moved_first_line_stops_the_cut(self):
        for text in (A + C, A + B + B + C, A + C[:11] + B + C[11:]):
            with self.assertRaises(SystemExit):
                mp.cut(text, HEADS)

    def test_first_lines_are_unique_and_every_part_is_valid_on_its_own(self):
        files = mp.parts()
        self.assertGreater(len(files), 20)
        text = mp.join(files)
        heads = [f.read_bytes().split(b'\n', 1)[0] + b'\n' for f in files]
        self.assertEqual(mp.cut(text, heads), [f.read_bytes() for f in files])
        self.assertEqual(mp.syntax(files), [])


if __name__ == '__main__':
    unittest.main()
