using System;
using System.IO;
using System.Text;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Data;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Navigation;
using System.Windows.Shapes;


namespace kosci___panel_gracza
{
    /// <summary>
    /// Interaction logic for MainWindow.xaml
    /// </summary>
    public partial class MainWindow : Window
    {
        int wynikGry = 0;
        string sciezka = System.IO.Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "gracze.txt");
        public MainWindow()
        {

            InitializeComponent();
        }

        private void btnZaszyfruj_Click(object sender, RoutedEventArgs e)
        {
            if (txtLogin.Text.Length < 3)
            {
                MessageBox.Show("Bledny login", "Blad", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            if (string.IsNullOrEmpty(txtHaslo.Text))
            {
                MessageBox.Show("Bledne haslo", "Blad", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            if (!SzyfrVigenere.CzyPoprawnyKlucz(txtKlucz.Text))
            {
                MessageBox.Show("Niepoprawny klucz", "Blad", MessageBoxButton.OK, MessageBoxImage.Warning);
                return;
            }

            string zaszyfrowanyLogin = SzyfrVigenere.Szyfruj(txtLogin.Text, txtKlucz.Text);
            string zaszyfrowaneHaslo = SzyfrVigenere.Szyfruj(txtHaslo.Text, txtKlucz.Text);

            zaszyLog.Text = "Zaszyfrowany login: "+ zaszyfrowanyLogin;
            zaszyHaslo.Text = "Zaszyfrowany haslo: " + zaszyfrowaneHaslo;

            File.AppendAllText(sciezka, zaszyfrowanyLogin + ";" + zaszyfrowaneHaslo + Environment.NewLine);

            txtHaslo.Text = "";
            btnOdszyfruj.IsEnabled = true;
            SekcjaRzucKoscmi.IsEnabled = true;
            MessageBox.Show("Dane gracza zostały zaszyfrowane i zapisane.", "INFO", MessageBoxButton.OK, MessageBoxImage.Information);

        }

        private void btnOdszyfruj_Click(object sender, RoutedEventArgs e)
        {
            MessageBox.Show("Login: " + txtLogin.Text + ", Haslo: " + SzyfrVigenere.Odszyfruj(zaszyHaslo.Text.ToString().Split(":")[1] ,txtKlucz.Text));
            return;
        }

        private void btnRzuc_Click(object sender, RoutedEventArgs e)
        {
            Random random = new Random();

            int liczbaKosci = int.Parse(
                ((ComboBoxItem)cbRzuty.SelectedItem).Content.ToString()
            );

            int[] kosci = new int[liczbaKosci];

            string[] symboleKosci =
            {
        "\u2680",
        "\u2681",
        "\u2682",
        "\u2683",
        "\u2684",
        "\u2685"
    };


            panelKosci.Children.Clear();

            int punkty = 0;

            for (int i = 0; i < liczbaKosci; i++)
            {

                kosci[i] = random.Next(1, 7);

                TextBlock kostka = new TextBlock();

                kostka.Text = symboleKosci[kosci[i] - 1];
                kostka.FontFamily = new FontFamily("Segoe UI Symbol");
                kostka.FontSize = 48;
                kostka.Margin = new Thickness(5);
                kostka.Foreground = Brushes.Black;

                panelKosci.Children.Add(kostka);
            }


            var grupy = kosci.GroupBy(k => k);

            foreach (var grupa in grupy)
            {
                if (grupa.Count() >= 2)
                {
                    punkty += grupa.Key * grupa.Count();
                }
            }

            wynikGry += punkty;

            txbWynikRzutu.Text = "Wynik tego rzutu: " + punkty + " pkt";
            txbWynikOgolny.Text = "Wynik gry: " + wynikGry + " pkt";
        }
    }

        private void btnResetuj_Click(object sender, RoutedEventArgs e)
        {
            wynikGry = 0;
            txbWynikRzutu.Text = "Wynik tego rzutu: 0pkt";
            txbWynikOgolny.Text = "Wynik gry: 0pkt";
            MessageBox.Show("Wynik zostal wyzerowany", "Info", MessageBoxButton.OK, MessageBoxImage.Information);
        }
    }
}