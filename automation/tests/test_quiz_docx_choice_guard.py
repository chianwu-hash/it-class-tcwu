import pathlib
import sys
import unittest
from lxml import etree

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / 'lib'))
from quiz_native_docx_content import has_vml_crop, split_options


class ChoiceGuard(unittest.TestCase):
    def test_visible_text_ignores_word_separator(self):
        paragraph = {'type': 'paragraph', 'runs': [{'type': 'text', 'text': '題目①春　②夏　③秋　④夏'}]}
        with self.assertRaisesRegex(ValueError, 'duplicate plain choice'):
            split_options({'layout': [paragraph], 'media': []})

    def test_image_choices_with_shared_text(self):
        runs = []
        for index, label in enumerate('①②③④'):
            runs.append({'type': 'text', 'text': label + '圖'})
            runs.append({'type': 'image', 'media_index': index})
        choices = split_options({'layout': [{'type': 'paragraph', 'runs': runs}],
                                 'media': [{'url': str(i)} for i in range(4)]})
        self.assertEqual([o['media'][0]['url'] for o in choices[1:]], list('0123'))

    def test_vml_signed_edges(self):
        for edge in ('cropleft', 'cropright', 'croptop', 'cropbottom'):
            for value, expected in [('0f', False), ('0.0', False), ('-500f', True),
                                    ('16384f', True), ('.25', True), ('25%', True)]:
                xml = f'<p xmlns:v="urn:schemas-microsoft-com:vml"><v:shape><v:imagedata {edge}="{value}"/></v:shape></p>'
                self.assertEqual(has_vml_crop(etree.fromstring(xml)), expected, (edge, value))


if __name__ == '__main__':
    unittest.main()
